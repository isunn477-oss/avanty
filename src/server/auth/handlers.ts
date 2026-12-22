import { z } from "zod";
import { problemResponse } from "../http/problem.js";
import {
  clearSessionCookie,
  createSessionCookie,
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

const SignupSchema = LoginSchema.extend({
  displayName: z.string().trim().min(1).max(80),
});

const RecoverySchema = z.object({
  email: z.string().trim().email().max(254),
});

const VerifySchema = z.object({
  tokenHash: z.string().trim().min(16).max(512),
  type: z.enum(["email", "signup", "recovery"]),
});

const PasswordUpdateSchema = z.object({
  password: z.string().min(12).max(256),
});

const ProviderSessionSchema = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1),
  expires_in: z.number().positive(),
});

const ProviderUserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email().optional(),
});

const ProfileSchema = z.array(
  z.object({
    display_name: z.string(),
  }),
);

const RoleRowsSchema = z.array(
  z.object({
    roles: z.union([
      z.object({ key: z.string() }),
      z.array(z.object({ key: z.string() })).min(1),
    ]),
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
  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (declaredLength > MAX_BODY_BYTES) return null;

  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) return null;

  try {
    return JSON.parse(raw) as unknown;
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
  };
}

async function getPublicUser(
  config: SupabaseConfig,
  accessToken: string,
): Promise<PublicUser> {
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
  const roleRow = roleRows[0];

  if (!profile || !roleRow) {
    throw new Error("The authenticated identity has no initialized AVANTY profile.");
  }

  const roleValue = Array.isArray(roleRow.roles)
    ? roleRow.roles[0]?.key
    : roleRow.roles.key;
  if (!roleValue) {
    throw new Error("The authenticated identity has no assigned AVANTY role.");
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
): Promise<Response> {
  const session = toAuthSession(providerPayload);
  const user = await getPublicUser(config, session.accessToken);
  return jsonResponse(
    { authenticated: true, user },
    200,
    { "Set-Cookie": createSessionCookie(session) },
  );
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
    await supabaseAuthRequest<unknown>(
      config,
      `signup?redirect_to=${encodeURIComponent(new URL("/acesso/", request.url).toString())}`,
      {
        body: {
          email: input.data.email,
          password: input.data.password,
          data: { display_name: input.data.displayName },
        },
      },
    );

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
      `recover?redirect_to=${encodeURIComponent(new URL("/acesso/", request.url).toString())}`,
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

async function refreshSession(
  config: SupabaseConfig,
  session: AuthSession,
): Promise<AuthSession> {
  const payload = await supabaseAuthRequest<unknown>(
    config,
    "token?grant_type=refresh_token",
    { body: { refresh_token: session.refreshToken } },
  );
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
    const response = await createAuthenticatedResponse(request, config, providerPayload);
    const payload = (await response.json()) as { authenticated: boolean; user: PublicUser };
    return jsonResponse(
      { ...payload, verificationType: input.data.type },
      response.status,
      { "Set-Cookie": response.headers.get("Set-Cookie") ?? "" },
    );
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

  try {
    const config = getSupabaseConfig();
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
    return jsonResponse(
      { updated: true, user },
      200,
      { "Set-Cookie": createSessionCookie(activeSession) },
    );
  } catch (error) {
    if (error instanceof SupabaseRequestError && [400, 401].includes(error.status)) {
      return withClearedCookie(
        errorResponse(request, "Session expired", 401, "SESSION_EXPIRED"),
      );
    }
    return providerFailure(request, error);
  }
}

export async function handleSession(request: Request): Promise<Response> {
  if (request.method !== "GET") {
    return errorResponse(request, "Method not allowed", 405, "METHOD_NOT_ALLOWED");
  }

  let config: SupabaseConfig;
  try {
    config = getSupabaseConfig();
  } catch (error) {
    return providerFailure(request, error);
  }

  const session: AuthSession | null = readSessionCookie(request);
  if (!session) {
    const response = jsonResponse({ authenticated: false }, 200);
    return withClearedCookie(response);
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

    return jsonResponse(
      { authenticated: true, user },
      200,
      { "Set-Cookie": createSessionCookie(activeSession) },
    );
  } catch (error) {
    if (error instanceof SupabaseRequestError && [400, 401].includes(error.status)) {
      return withClearedCookie(jsonResponse({ authenticated: false }, 200));
    }
    return providerFailure(request, error);
  }
}

export async function handleLogout(request: Request): Promise<Response> {
  const methodError = requirePost(request);
  if (methodError) return methodError;
  const originError = checkSameOrigin(request);
  if (originError) return originError;

  let session: AuthSession | null = null;
  try {
    session = readSessionCookie(request);
  } catch {
    session = null;
  }
  const clearCookie = clearSessionCookie();

  if (session) {
    try {
      const config = getSupabaseConfig();
      await supabaseAuthRequest<unknown>(config, "logout", {
        method: "POST",
        accessToken: session.accessToken,
      });
    } catch {
      // Local logout must succeed even when the provider is unavailable.
    }
  }

  return new Response(null, {
    status: 204,
    headers: {
      "Cache-Control": "no-store, max-age=0",
      "Set-Cookie": clearCookie,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
