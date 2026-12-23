import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { problemResponse } from "../http/problem.js";
import {
  clearOAuthAttemptCookie,
  clearPendingMfaCookie,
  clearSessionCookie,
  createOAuthAttemptCookie,
  createPendingMfaCookie,
  createSessionCookie,
  readOAuthAttemptCookie,
  readPendingMfaCookie,
  readSessionCookie,
  type AuthSession,
} from "./session.js";
import {
  getSupabaseConfig,
  SupabaseConfigurationError,
  SupabaseRequestError,
  supabaseAuthRequest,
  supabaseRestRequest,
  type SupabaseConfig,
} from "./supabase.js";

const LoginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(256),
});

const SignupSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(12).max(256),
  displayName: z.string().trim().min(1).max(80),
});

const VerifySchema = z.object({
  tokenHash: z.string().trim().min(16).max(512),
  type: z.enum(["email", "signup", "recovery"]),
});

const PasswordUpdateSchema = z.object({
  password: z.string().min(12).max(256),
});

const RecoverySchema = z.object({
  email: z.string().trim().email().max(254),
});

const MfaVerifySchema = z.object({
  factorId: z.string().uuid(),
  code: z.string().regex(/^\d{6}$/),
});

const MfaEnrollSchema = z.object({
  friendlyName: z.string().trim().min(1).max(80).default("AVANTY Authenticator"),
});

const MfaChallengeSchema = z.object({
  id: z.string().uuid(),
});

const MfaEnrollResponseSchema = z.object({
  id: z.string().uuid(),
  type: z.literal("totp"),
  friendly_name: z.string().nullable().optional(),
  totp: z.object({
    qr_code: z.string().min(1),
    secret: z.string().min(1),
    uri: z.string().min(1),
  }),
});

const ProviderSessionSchema = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1),
  expires_in: z.number().positive(),
});

const ProviderUserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email().optional(),
  factors: z
    .array(
      z.object({
        id: z.string().uuid(),
        factor_type: z.enum(["totp", "phone", "webauthn"]),
        status: z.enum(["verified", "unverified"]),
        friendly_name: z.string().max(80).nullable().optional(),
      }),
    )
    .optional()
    .default([]),
});

const ProfileSchema = z.array(
  z.object({
    display_name: z.string(),
  }),
);

const RoleRowsSchema = z.array(
  z.object({
    roles: z.union([z.object({ key: z.string() }), z.array(z.object({ key: z.string() })).min(1)]),
  }),
);

const AllowedRoleSchema = z.enum(["reader", "member", "editor", "admin"]);

const MAX_BODY_BYTES = 8_192;
const SESSION_REFRESH_SKEW_MS = 30_000;

interface PublicUser {
  id: string;
  email: string;
  displayName: string;
  role: z.infer<typeof AllowedRoleSchema>;
  mfaFactors: Array<{ id: string; type: string; status: string; friendlyName: string | null }>;
}

function requestId(request: Request): string {
  return request.headers.get("x-vercel-id") ?? crypto.randomUUID();
}

function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
      Pragma: "no-cache",
      Vary: "Cookie",
      "X-Content-Type-Options": "nosniff",
      ...extraHeaders,
    },
  });
}

function errorResponse(
  request: Request,
  title: string,
  status: number,
  code: string,
  detail?: string,
): Response {
  return problemResponse({
    title,
    status,
    code,
    ...(detail ? { detail } : {}),
    instance: new URL(request.url).pathname,
    requestId: requestId(request),
  });
}

function withClearedCookie(response: Response): Response {
  response.headers.append("Set-Cookie", clearSessionCookie());
  return response;
}

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

async function readJson(request: Request): Promise<unknown | null> {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.split(";")[0]?.trim().toLowerCase() !== "application/json") return null;

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) return null;

  const reader = request.body?.getReader();
  if (!reader) return null;

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_BODY_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } catch {
    return null;
  }

  const bytes = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return JSON.parse(new TextDecoder().decode(bytes)) as unknown;
  } catch {
    return null;
  }
}

function toPublicUser(
  user: z.infer<typeof ProviderUserSchema>,
  displayName: string,
  role: string,
): PublicUser {
  return {
    id: user.id,
    email: user.email ?? "",
    displayName,
    role: AllowedRoleSchema.parse(role),
    mfaFactors: user.factors.map((factor) => ({
      id: factor.id,
      type: factor.factor_type,
      status: factor.status,
      friendlyName: factor.friendly_name ?? null,
    })),
  };
}

async function getPublicUser(config: SupabaseConfig, accessToken: string): Promise<PublicUser> {
  const userPayload = await supabaseAuthRequest<unknown>(config, "user", {
    method: "GET",
    accessToken,
  });
  const user = ProviderUserSchema.parse(userPayload);
  const userId = encodeURIComponent(user.id);

  const [profilePayload, rolePayload] = await Promise.all([
    supabaseRestRequest<unknown>(
      config,
      `profiles?id=eq.${userId}&select=display_name`,
      accessToken,
    ),
    supabaseRestRequest<unknown>(
      config,
      `user_roles?user_id=eq.${userId}&select=roles(key)`,
      accessToken,
    ),
  ]);

  const profiles = ProfileSchema.parse(profilePayload);
  const roleRows = RoleRowsSchema.parse(rolePayload);
  const profile = profiles[0];

  if (!profile || roleRows.length === 0) {
    throw new Error("The authenticated identity has no initialized AVANTY profile or role.");
  }

  const roleValues = roleRows.flatMap((row) =>
    Array.isArray(row.roles) ? row.roles.map((role) => role.key) : [row.roles.key],
  );
  const rolePriority = ["admin", "editor", "member", "reader"];
  const roleValue = rolePriority.find((role) => roleValues.includes(role));

  if (!roleValue) {
    throw new Error("The authenticated identity has no recognized AVANTY role.");
  }

  return toPublicUser(user, profile.display_name, roleValue);
}

function toAuthSession(payload: unknown): AuthSession {
  const session = ProviderSessionSchema.parse(payload);
  return {
    accessToken: session.access_token,
    refreshToken: session.refresh_token,
    expiresAt: Date.now() + session.expires_in * 1_000,
  };
}

function providerFailure(request: Request, error: unknown): Response {
  if (error instanceof SupabaseConfigurationError) {
    return errorResponse(
      request,
      "Authentication unavailable",
      503,
      "AUTH_NOT_CONFIGURED",
      "Supabase URL, public key and server cookie secret must be configured before account access is enabled.",
    );
  }

  if (error instanceof SupabaseRequestError) {
    if (error.status === 400 || error.status === 401) {
      return errorResponse(
        request,
        "Authentication failed",
        401,
        "AUTHENTICATION_FAILED",
        "The submitted credentials could not be verified.",
      );
    }
    if (error.status === 429) {
      return errorResponse(
        request,
        "Too many attempts",
        429,
        "AUTH_RATE_LIMITED",
        "Wait before trying again.",
      );
    }
  }

  return errorResponse(
    request,
    "Authentication service unavailable",
    503,
    "AUTH_PROVIDER_UNAVAILABLE",
    "The identity provider could not complete the request. No session was created.",
  );
}

function checkSameOrigin(request: Request): Response | null {
  if (isSameOrigin(request)) return null;
  return errorResponse(
    request,
    "Cross-origin request rejected",
    403,
    "CSRF_ORIGIN_REJECTED",
    "This endpoint accepts same-origin browser requests only.",
  );
}

function requirePost(request: Request): Response | null {
  if (request.method === "POST") return null;
  return errorResponse(request, "Method not allowed", 405, "METHOD_NOT_ALLOWED");
}

async function createAuthenticatedResponse(
  request: Request,
  config: SupabaseConfig,
  providerPayload: unknown,
  options: { purpose?: "login" | "recovery"; verificationType?: string } = {},
): Promise<Response> {
  const session = toAuthSession(providerPayload);
  const user = await getPublicUser(config, session.accessToken);
  const verifiedTotpFactors = user.mfaFactors
    .filter((factor) => factor.type === "totp" && factor.status === "verified")
    .map((factor) => ({ id: factor.id, friendlyName: factor.friendlyName }));

  if (verifiedTotpFactors.length > 0) {
    const response = jsonResponse(
      {
        authenticated: false,
        mfaRequired: true,
        factors: verifiedTotpFactors,
        passwordResetRequired: options.purpose === "recovery",
      },
      202,
    );
    response.headers.append(
      "Set-Cookie",
      createPendingMfaCookie({
        session,
        factors: verifiedTotpFactors,
        purpose: options.purpose ?? "login",
        expiresAt: Date.now() + 5 * 60_000,
      }),
    );
    response.headers.append("Set-Cookie", clearSessionCookie());
    return response;
  }

  return jsonResponse(
    {
      authenticated: true,
      user,
      ...(options.verificationType ? { verificationType: options.verificationType } : {}),
      ...(options.purpose === "recovery" ? { passwordResetRequired: true } : {}),
    },
    200,
    { "Set-Cookie": createSessionCookie(session) },
  );
}

const OAuthProviderSchema = z.enum(["google", "github"]);

function getPublicOrigin(request: Request): string {
  const configured = process.env.AVANTY_PUBLIC_BASE_URL;
  if (configured) {
    const url = new URL(configured);
    if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
      throw new SupabaseConfigurationError();
    }
    return url.origin;
  }
  if (process.env.NODE_ENV === "production") {
    throw new SupabaseConfigurationError();
  }
  return new URL(request.url).origin;
}

function redirectWithCookies(location: string, cookies: string[]): Response {
  const headers = new Headers({
    Location: location,
    "Cache-Control": "no-store, max-age=0",
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
  });
  for (const cookie of cookies) headers.append("Set-Cookie", cookie);
  return new Response(null, { status: 302, headers });
}

function responseCookies(response: Response): string[] {
  const headers = response.headers as Headers & { getSetCookie?: () => string[] };
  const cookies = headers.getSetCookie?.() ?? [];
  if (cookies.length > 0) return cookies;
  const cookie = headers.get("set-cookie");
  return cookie ? [cookie] : [];
}

export async function handleOAuthStart(request: Request): Promise<Response> {
  if (request.method !== "GET") {
    return errorResponse(request, "Method not allowed", 405, "METHOD_NOT_ALLOWED");
  }
  const origin = request.headers.get("origin");
  if (origin && !isSameOrigin(request)) {
    return errorResponse(request, "Cross-origin request rejected", 403, "CSRF_ORIGIN_REJECTED");
  }

  const provider = OAuthProviderSchema.safeParse(new URL(request.url).searchParams.get("provider"));
  if (!provider.success) {
    return errorResponse(request, "OAuth provider not supported", 400, "OAUTH_PROVIDER_INVALID");
  }

  try {
    const config = getSupabaseConfig();
    const publicOrigin = getPublicOrigin(request);
    const state = randomBytes(32).toString("base64url");
    const verifier = randomBytes(32).toString("base64url");
    const challenge = createHash("sha256").update(verifier).digest("base64url");
    const redirectTo = new URL("/api/v1/auth/oauth/callback", publicOrigin);
    redirectTo.searchParams.set("state", state);

    const authorizationUrl = new URL("/auth/v1/authorize", config.url);
    authorizationUrl.searchParams.set("provider", provider.data);
    authorizationUrl.searchParams.set("redirect_to", redirectTo.toString());
    authorizationUrl.searchParams.set("code_challenge", challenge);
    authorizationUrl.searchParams.set("code_challenge_method", "s256");

    const cookie = createOAuthAttemptCookie({
      state,
      verifier,
      expiresAt: Date.now() + 5 * 60_000,
    });

    return new Response(null, {
      status: 302,
      headers: {
        Location: authorizationUrl.toString(),
        "Cache-Control": "no-store, max-age=0",
        "Referrer-Policy": "no-referrer",
        "Set-Cookie": cookie,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return providerFailure(request, error);
  }
}

export async function handleOAuthCallback(request: Request): Promise<Response> {
  if (request.method !== "GET") {
    return errorResponse(request, "Method not allowed", 405, "METHOD_NOT_ALLOWED");
  }

  let publicOrigin: string;
  try {
    publicOrigin = getPublicOrigin(request);
  } catch (error) {
    return providerFailure(request, error);
  }

  const callbackUrl = new URL(request.url);
  const code = callbackUrl.searchParams.get("code") ?? "";
  const receivedState = callbackUrl.searchParams.get("state") ?? "";
  const attempt = readOAuthAttemptCookie(request);

  if (
    !attempt ||
    !code ||
    code.length > 2_048 ||
    !receivedState ||
    receivedState.length !== attempt.state.length ||
    !timingSafeEqual(Buffer.from(receivedState), Buffer.from(attempt.state))
  ) {
    return redirectWithCookies(new URL("/acesso/?oauth=invalid", publicOrigin).toString(), [
      clearOAuthAttemptCookie(),
    ]);
  }

  try {
    const config = getSupabaseConfig();
    const providerPayload = await supabaseAuthRequest<unknown>(config, "token?grant_type=pkce", {
      body: {
        auth_code: code,
        code_verifier: attempt.verifier,
      },
    });
    const sessionResponse = await createAuthenticatedResponse(request, config, providerPayload);

    if (!sessionResponse.ok) {
      return redirectWithCookies(new URL("/acesso/?oauth=error", publicOrigin).toString(), [
        clearOAuthAttemptCookie(),
      ]);
    }

    return redirectWithCookies(new URL("/acesso/?oauth=success", publicOrigin).toString(), [
      ...responseCookies(sessionResponse),
      clearOAuthAttemptCookie(),
    ]);
  } catch {
    return redirectWithCookies(new URL("/acesso/?oauth=error", publicOrigin).toString(), [
      clearOAuthAttemptCookie(),
    ]);
  }
}

export async function handleLogin(request: Request): Promise<Response> {
  const methodError = requirePost(request);
  if (methodError) return methodError;
  const originError = checkSameOrigin(request);
  if (originError) return originError;

  const body = await readJson(request);
  const input = LoginSchema.safeParse(body);
  if (!input.success) {
    return errorResponse(
      request,
      "Invalid credentials payload",
      400,
      "VALIDATION_ERROR",
      "Provide a valid e-mail address and a password of at least eight characters.",
    );
  }

  try {
    const config = getSupabaseConfig();
    const providerPayload = await supabaseAuthRequest<unknown>(
      config,
      "token?grant_type=password",
      { body: input.data },
    );
    return await createAuthenticatedResponse(request, config, providerPayload);
  } catch (error) {
    return providerFailure(request, error);
  }
}

export async function handleSignup(request: Request): Promise<Response> {
  const methodError = requirePost(request);
  if (methodError) return methodError;
  const originError = checkSameOrigin(request);
  if (originError) return originError;

  const body = await readJson(request);
  const input = SignupSchema.safeParse(body);
  if (!input.success) {
    return errorResponse(
      request,
      "Invalid registration payload",
      400,
      "VALIDATION_ERROR",
      "Provide a valid e-mail, password and display name.",
    );
  }

  try {
    const config = getSupabaseConfig();
    const providerPayload = await supabaseAuthRequest<unknown>(
      config,
      "signup?redirect_to=" + encodeURIComponent(new URL("/acesso/", request.url).toString()),
      {
        body: {
          email: input.data.email,
          password: input.data.password,
          data: { display_name: input.data.displayName },
        },
      },
    );

    if (ProviderSessionSchema.safeParse(providerPayload).success) {
      return await createAuthenticatedResponse(request, config, providerPayload);
    }

    return jsonResponse(
      {
        accepted: true,
        message:
          "If registration is accepted by the identity provider, follow the e-mail confirmation instructions.",
      },
      202,
    );
  } catch (error) {
    if (error instanceof SupabaseRequestError && error.status === 429) {
      return providerFailure(request, error);
    }
    if (error instanceof SupabaseConfigurationError || error instanceof SupabaseRequestError) {
      return providerFailure(request, error);
    }
    return providerFailure(request, error);
  }
}

export async function handleRecovery(request: Request): Promise<Response> {
  const methodError = requirePost(request);
  if (methodError) return methodError;
  const originError = checkSameOrigin(request);
  if (originError) return originError;

  const body = await readJson(request);
  const input = RecoverySchema.safeParse(body);
  if (!input.success) {
    return errorResponse(
      request,
      "Invalid recovery payload",
      400,
      "VALIDATION_ERROR",
      "Provide a valid e-mail address.",
    );
  }

  try {
    const config = getSupabaseConfig();
    await supabaseAuthRequest<unknown>(
      config,
      "recover?redirect_to=" + encodeURIComponent(new URL("/acesso/", request.url).toString()),
      { body: { email: input.data.email } },
    );
    return jsonResponse(
      {
        accepted: true,
        message: "If the account exists, recovery instructions will be sent by e-mail.",
      },
      202,
    );
  } catch (error) {
    return providerFailure(request, error);
  }
}

async function refreshSession(config: SupabaseConfig, session: AuthSession): Promise<AuthSession> {
  const payload = await supabaseAuthRequest<unknown>(config, "token?grant_type=refresh_token", {
    body: { refresh_token: session.refreshToken },
  });
  return toAuthSession(payload);
}

export async function handleVerify(request: Request): Promise<Response> {
  const methodError = requirePost(request);
  if (methodError) return methodError;
  const originError = checkSameOrigin(request);
  if (originError) return originError;

  const body = await readJson(request);
  const input = VerifySchema.safeParse(body);
  if (!input.success) {
    return errorResponse(
      request,
      "Invalid verification payload",
      400,
      "VALIDATION_ERROR",
      "The verification link is invalid or incomplete.",
    );
  }

  try {
    const config = getSupabaseConfig();
    const providerPayload = await supabaseAuthRequest<unknown>(config, "verify", {
      body: {
        token_hash: input.data.tokenHash,
        type: input.data.type,
      },
    });
    return await createAuthenticatedResponse(request, config, providerPayload, {
      purpose: input.data.type === "recovery" ? "recovery" : "login",
      verificationType: input.data.type,
    });
  } catch (error) {
    return providerFailure(request, error);
  }
}

export async function handlePasswordUpdate(request: Request): Promise<Response> {
  const methodError = requirePost(request);
  if (methodError) return methodError;
  const originError = checkSameOrigin(request);
  if (originError) return originError;

  const body = await readJson(request);
  const input = PasswordUpdateSchema.safeParse(body);
  if (!input.success) {
    return errorResponse(
      request,
      "Invalid password",
      400,
      "VALIDATION_ERROR",
      "Use a password with at least 12 characters.",
    );
  }

  let session: AuthSession | null;
  try {
    session = readSessionCookie(request);
  } catch {
    session = null;
  }
  if (!session) {
    return withClearedCookie(
      errorResponse(request, "Session required", 401, "AUTHENTICATION_REQUIRED"),
    );
  }

  let config: SupabaseConfig;
  try {
    config = getSupabaseConfig();
  } catch (error) {
    return withClearedCookie(providerFailure(request, error));
  }

  try {
    let activeSession = session;
    if (activeSession.expiresAt <= Date.now() + SESSION_REFRESH_SKEW_MS) {
      activeSession = await refreshSession(config, activeSession);
    }

    try {
      await supabaseAuthRequest<unknown>(config, "user", {
        method: "PUT",
        accessToken: activeSession.accessToken,
        body: { password: input.data.password },
      });
    } catch (error) {
      if (!(error instanceof SupabaseRequestError) || error.status !== 401) {
        throw error;
      }
      activeSession = await refreshSession(config, activeSession);
      await supabaseAuthRequest<unknown>(config, "user", {
        method: "PUT",
        accessToken: activeSession.accessToken,
        body: { password: input.data.password },
      });
    }

    const user = await getPublicUser(config, activeSession.accessToken);
    return jsonResponse({ updated: true, user }, 200, {
      "Set-Cookie": createSessionCookie(activeSession),
    });
  } catch (error) {
    if (error instanceof SupabaseRequestError && error.status === 422) {
      return errorResponse(
        request,
        "Password rejected",
        400,
        "PASSWORD_POLICY_REJECTED",
        "The new password does not satisfy the identity provider's password policy.",
      );
    }
    if (error instanceof SupabaseRequestError && [400, 401].includes(error.status)) {
      return withClearedCookie(errorResponse(request, "Session expired", 401, "SESSION_EXPIRED"));
    }
    return providerFailure(request, error);
  }
}

export async function handleSession(request: Request): Promise<Response> {
  if (request.method !== "GET") {
    return errorResponse(request, "Method not allowed", 405, "METHOD_NOT_ALLOWED");
  }

  let session: AuthSession | null;
  try {
    session = readSessionCookie(request);
  } catch {
    session = null;
  }
  if (!session) {
    const pending = readPendingMfaCookie(request);
    if (pending) {
      return jsonResponse(
        {
          authenticated: false,
          mfaRequired: true,
          factors: pending.factors,
          passwordResetRequired: pending.purpose === "recovery",
        },
        200,
      );
    }
    return withCookies(jsonResponse({ authenticated: false }, 200), [
      clearSessionCookie(),
      clearPendingMfaCookie(),
    ]);
  }

  let config: SupabaseConfig;
  try {
    config = getSupabaseConfig();
  } catch (error) {
    return withClearedCookie(providerFailure(request, error));
  }

  try {
    let activeSession = session;
    let user: PublicUser;

    if (activeSession.expiresAt <= Date.now() + SESSION_REFRESH_SKEW_MS) {
      activeSession = await refreshSession(config, activeSession);
    }

    try {
      user = await getPublicUser(config, activeSession.accessToken);
    } catch (error) {
      if (!(error instanceof SupabaseRequestError) || error.status !== 401) {
        throw error;
      }
      activeSession = await refreshSession(config, activeSession);
      user = await getPublicUser(config, activeSession.accessToken);
    }

    return jsonResponse({ authenticated: true, user }, 200, {
      "Set-Cookie": createSessionCookie(activeSession),
    });
  } catch (error) {
    if (error instanceof SupabaseRequestError && [400, 401].includes(error.status)) {
      return withClearedCookie(jsonResponse({ authenticated: false }, 200));
    }
    return providerFailure(request, error);
  }
}

async function readActiveSession(
  request: Request,
  config: SupabaseConfig,
): Promise<{ session: AuthSession; user: PublicUser } | null> {
  let session = readSessionCookie(request);
  if (!session) return null;

  if (session.expiresAt <= Date.now() + SESSION_REFRESH_SKEW_MS) {
    session = await refreshSession(config, session);
  }

  try {
    const user = await getPublicUser(config, session.accessToken);
    return { session, user };
  } catch (error) {
    if (!(error instanceof SupabaseRequestError) || error.status !== 401) throw error;
    session = await refreshSession(config, session);
    const user = await getPublicUser(config, session.accessToken);
    return { session, user };
  }
}

async function requestMfaChallenge(
  config: SupabaseConfig,
  session: AuthSession,
  factorId: string,
): Promise<string> {
  const payload = await supabaseAuthRequest<unknown>(
    config,
    `factors/${encodeURIComponent(factorId)}/challenge`,
    {
      method: "POST",
      accessToken: session.accessToken,
      body: { factorId },
    },
  );
  return MfaChallengeSchema.parse(payload).id;
}

async function verifyMfaChallenge(
  config: SupabaseConfig,
  session: AuthSession,
  factorId: string,
  code: string,
): Promise<AuthSession> {
  const challengeId = await requestMfaChallenge(config, session, factorId);
  const payload = await supabaseAuthRequest<unknown>(
    config,
    `factors/${encodeURIComponent(factorId)}/verify`,
    {
      method: "POST",
      accessToken: session.accessToken,
      body: { challenge_id: challengeId, code },
    },
  );
  return toAuthSession(payload);
}

function withCookies(response: Response, cookies: string[]): Response {
  for (const cookie of cookies) response.headers.append("Set-Cookie", cookie);
  return response;
}

export async function handleMfaVerify(request: Request): Promise<Response> {
  const methodError = requirePost(request);
  if (methodError) return methodError;
  const originError = checkSameOrigin(request);
  if (originError) return originError;

  const body = await readJson(request);
  const input = MfaVerifySchema.safeParse(body);
  if (!input.success) {
    return errorResponse(request, "Invalid verification code", 400, "MFA_CODE_INVALID");
  }

  const pending = readPendingMfaCookie(request);
  if (!pending) {
    return withClearedCookie(
      errorResponse(request, "MFA verification expired", 401, "MFA_CHALLENGE_EXPIRED"),
    );
  }

  if (!pending.factors.some((factor) => factor.id === input.data.factorId)) {
    return errorResponse(request, "Factor not available", 403, "MFA_FACTOR_NOT_ALLOWED");
  }

  try {
    const config = getSupabaseConfig();
    const activeSession =
      pending.session.expiresAt <= Date.now() + SESSION_REFRESH_SKEW_MS
        ? await refreshSession(config, pending.session)
        : pending.session;
    const verifiedSession = await verifyMfaChallenge(
      config,
      activeSession,
      input.data.factorId,
      input.data.code,
    );
    const user = await getPublicUser(config, verifiedSession.accessToken);
    return withCookies(
      jsonResponse(
        {
          authenticated: true,
          user,
          ...(pending.purpose === "recovery" ? { passwordResetRequired: true } : {}),
        },
        200,
        { "Set-Cookie": createSessionCookie(verifiedSession) },
      ),
      [clearPendingMfaCookie()],
    );
  } catch (error) {
    if (error instanceof SupabaseRequestError && [400, 401, 422].includes(error.status)) {
      return errorResponse(
        request,
        "Verification code rejected",
        401,
        "MFA_CODE_REJECTED",
        "Check the current code in your authenticator and try again.",
      );
    }
    return providerFailure(request, error);
  }
}

export async function handleMfaFactors(request: Request): Promise<Response> {
  if (request.method !== "GET") {
    return errorResponse(request, "Method not allowed", 405, "METHOD_NOT_ALLOWED");
  }

  try {
    const config = getSupabaseConfig();
    const active = await readActiveSession(request, config);
    if (!active) {
      return withClearedCookie(
        errorResponse(request, "Session required", 401, "AUTHENTICATION_REQUIRED"),
      );
    }

    return jsonResponse(
      {
        factors: active.user.mfaFactors.map((factor) => ({
          id: factor.id,
          type: factor.type,
          status: factor.status,
          friendlyName: factor.friendlyName,
        })),
      },
      200,
      { "Set-Cookie": createSessionCookie(active.session) },
    );
  } catch (error) {
    return providerFailure(request, error);
  }
}

export async function handleMfaEnroll(request: Request): Promise<Response> {
  const methodError = requirePost(request);
  if (methodError) return methodError;
  const originError = checkSameOrigin(request);
  if (originError) return originError;

  const input = MfaEnrollSchema.safeParse(await readJson(request));
  if (!input.success) {
    return errorResponse(request, "Invalid factor name", 400, "VALIDATION_ERROR");
  }

  try {
    const config = getSupabaseConfig();
    const active = await readActiveSession(request, config);
    if (!active) {
      return withClearedCookie(
        errorResponse(request, "Session required", 401, "AUTHENTICATION_REQUIRED"),
      );
    }

    const payload = await supabaseAuthRequest<unknown>(config, "factors", {
      method: "POST",
      accessToken: active.session.accessToken,
      body: {
        factor_type: "totp",
        friendly_name: input.data.friendlyName,
        issuer: "AVANTY",
      },
    });
    const factor = MfaEnrollResponseSchema.parse(payload);
    const qrCode = factor.totp.qr_code.startsWith("data:")
      ? factor.totp.qr_code
      : `data:image/svg+xml;utf-8,${encodeURIComponent(factor.totp.qr_code)}`;

    return jsonResponse(
      {
        factor: {
          id: factor.id,
          type: factor.type,
          friendlyName: factor.friendly_name ?? input.data.friendlyName,
          qrCode,
          secret: factor.totp.secret,
          uri: factor.totp.uri,
          status: "unverified",
        },
      },
      201,
      { "Set-Cookie": createSessionCookie(active.session) },
    );
  } catch (error) {
    return providerFailure(request, error);
  }
}

export async function handleMfaEnrollVerify(request: Request): Promise<Response> {
  const methodError = requirePost(request);
  if (methodError) return methodError;
  const originError = checkSameOrigin(request);
  if (originError) return originError;

  const input = MfaVerifySchema.safeParse(await readJson(request));
  if (!input.success) {
    return errorResponse(request, "Invalid verification code", 400, "MFA_CODE_INVALID");
  }

  try {
    const config = getSupabaseConfig();
    const active = await readActiveSession(request, config);
    if (!active) {
      return withClearedCookie(
        errorResponse(request, "Session required", 401, "AUTHENTICATION_REQUIRED"),
      );
    }

    const factor = active.user.mfaFactors.find(
      (item) =>
        item.id === input.data.factorId && item.type === "totp" && item.status === "unverified",
    );
    if (!factor) {
      return errorResponse(request, "Unverified factor not found", 404, "MFA_FACTOR_NOT_FOUND");
    }

    const verifiedSession = await verifyMfaChallenge(
      config,
      active.session,
      input.data.factorId,
      input.data.code,
    );
    const user = await getPublicUser(config, verifiedSession.accessToken);
    return jsonResponse({ enrolled: true, user }, 200, {
      "Set-Cookie": createSessionCookie(verifiedSession),
    });
  } catch (error) {
    if (error instanceof SupabaseRequestError && [400, 401, 422].includes(error.status)) {
      return errorResponse(
        request,
        "Verification code rejected",
        401,
        "MFA_CODE_REJECTED",
        "Check the current code in your authenticator and try again.",
      );
    }
    return providerFailure(request, error);
  }
}

export async function handleMfaRemove(request: Request): Promise<Response> {
  const methodError = requirePost(request);
  if (methodError) return methodError;
  const originError = checkSameOrigin(request);
  if (originError) return originError;

  const input = MfaVerifySchema.safeParse(await readJson(request));
  if (!input.success) {
    return errorResponse(request, "Invalid verification payload", 400, "VALIDATION_ERROR");
  }

  try {
    const config = getSupabaseConfig();
    const active = await readActiveSession(request, config);
    if (!active) {
      return withClearedCookie(
        errorResponse(request, "Session required", 401, "AUTHENTICATION_REQUIRED"),
      );
    }

    const factor = active.user.mfaFactors.find(
      (item) =>
        item.id === input.data.factorId && item.type === "totp" && item.status === "verified",
    );
    if (!factor) {
      return errorResponse(request, "Verified factor not found", 404, "MFA_FACTOR_NOT_FOUND");
    }

    const aal2Session = await verifyMfaChallenge(
      config,
      active.session,
      input.data.factorId,
      input.data.code,
    );
    await supabaseAuthRequest<unknown>(
      config,
      `factors/${encodeURIComponent(input.data.factorId)}`,
      {
        method: "DELETE",
        accessToken: aal2Session.accessToken,
      },
    );

    const user = await getPublicUser(config, aal2Session.accessToken);
    return jsonResponse({ removed: true, user }, 200, {
      "Set-Cookie": createSessionCookie(aal2Session),
    });
  } catch (error) {
    if (error instanceof SupabaseRequestError && [400, 401, 422].includes(error.status)) {
      return errorResponse(
        request,
        "Factor removal rejected",
        401,
        "MFA_STEP_UP_REQUIRED",
        "The factor could not be removed. Verify your current authenticator code and try again.",
      );
    }
    return providerFailure(request, error);
  }
}

export async function handleLogout(request: Request): Promise<Response> {
  const methodError = requirePost(request);
  if (methodError) return methodError;
  const originError = checkSameOrigin(request);
  if (originError) return originError;

  const session: AuthSession | null = (() => {
    try {
      return readSessionCookie(request);
    } catch {
      return null;
    }
  })();
  const pending = readPendingMfaCookie(request);
  const revocationSession = session ?? pending?.session;

  if (revocationSession) {
    try {
      const config = getSupabaseConfig();
      await supabaseAuthRequest<unknown>(config, "logout", {
        method: "POST",
        accessToken: revocationSession.accessToken,
      });
    } catch {
      // Local logout remains effective when provider-side revocation is unavailable.
    }
  }

  return withCookies(
    new Response(null, {
      status: 204,
      headers: {
        "Cache-Control": "no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    }),
    [clearSessionCookie(), clearPendingMfaCookie(), clearOAuthAttemptCookie()],
  );
}
