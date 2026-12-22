import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  handleLogin,
  handleLogout,
  handleMfaEnroll,
  handleMfaEnrollVerify,
  handleMfaRemove,
  handleMfaVerify,
  handleOAuthCallback,
  handleOAuthStart,
  handlePasswordUpdate,
  handleRecovery,
  handleSession,
  handleVerify,
} from "../src/server/auth/handlers.js";
import { createSessionCookie } from "../src/server/auth/session.js";

const USER_ID = "00000000-0000-4000-8000-000000000099";
const ACCESS_TOKEN = "access-token-must-remain-on-server";
const REFRESH_TOKEN = "refresh-token-must-remain-on-server";
const COOKIE_SECRET = "test-auth-cookie-secret-with-strong-random-length";
const MFA_FACTOR_ID = "00000000-0000-4000-8000-000000000201";
const MFA_CHALLENGE_ID = "00000000-0000-4000-8000-000000000202";
const originalEnv = {
  nodeEnv: process.env.NODE_ENV,
  url: process.env.AVANTY_SUPABASE_URL,
  anonKey: process.env.AVANTY_SUPABASE_ANON_KEY,
  cookieSecret: process.env.AVANTY_AUTH_COOKIE_SECRET,
  publicBaseUrl: process.env.AVANTY_PUBLIC_BASE_URL,
};

const providerSession = {
  access_token: ACCESS_TOKEN,
  refresh_token: REFRESH_TOKEN,
  expires_in: 3_600,
};

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function authenticatedRequest(path: string, body?: unknown, cookie?: string): Request {
  return new Request("https://avanty.test" + path, {
    method: "POST",
    headers: {
      origin: "https://avanty.test",
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
      ...(cookie ? { cookie: cookie.split(";")[0] ?? "" } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

function sessionCookie(expiresAt = Date.now() + 5 * 60_000): string {
  return createSessionCookie({
    accessToken: ACCESS_TOKEN,
    refreshToken: REFRESH_TOKEN,
    expiresAt,
  });
}

let fetchMock: ReturnType<typeof vi.fn<typeof fetch>>;
let mockFactors: Array<{
  id: string;
  factor_type: "totp" | "phone" | "webauthn";
  status: "verified" | "unverified";
  friendly_name: string;
}>;

beforeEach(() => {
  process.env.NODE_ENV = "test";
  process.env.AVANTY_SUPABASE_URL = "https://avanty-test.supabase.co";
  process.env.AVANTY_SUPABASE_ANON_KEY = "test-anon-key";
  process.env.AVANTY_AUTH_COOKIE_SECRET = COOKIE_SECRET;
  process.env.AVANTY_PUBLIC_BASE_URL = "https://avanty.test";
  mockFactors = [];

  fetchMock = vi.fn<typeof fetch>(async (input, init) => {
    const url = new URL(input instanceof Request ? input.url : String(input));
    const method = init?.method ?? (input instanceof Request ? input.method : "GET");

    if (
      url.pathname.endsWith("/auth/v1/token") &&
      url.searchParams.get("grant_type") === "password"
    ) {
      return jsonResponse(providerSession);
    }
    if (
      url.pathname.endsWith("/auth/v1/token") &&
      url.searchParams.get("grant_type") === "refresh_token"
    ) {
      return jsonResponse({
        ...providerSession,
        access_token: "rotated-access-token",
        refresh_token: "rotated-refresh-token",
      });
    }
    if (url.pathname.endsWith("/auth/v1/verify")) {
      return jsonResponse(providerSession);
    }
    if (url.pathname.endsWith("/auth/v1/token") && url.searchParams.get("grant_type") === "pkce") {
      return jsonResponse(providerSession);
    }
    if (/\/auth\/v1\/factors\/[^/]+\/challenge$/.test(url.pathname)) {
      return jsonResponse({ id: MFA_CHALLENGE_ID });
    }
    if (/\/auth\/v1\/factors\/[^/]+\/verify$/.test(url.pathname)) {
      mockFactors = mockFactors.map((factor) => ({ ...factor, status: "verified" }));
      return jsonResponse(providerSession);
    }
    if (url.pathname.endsWith("/auth/v1/factors") && method === "POST") {
      mockFactors = [
        {
          id: MFA_FACTOR_ID,
          factor_type: "totp",
          status: "unverified",
          friendly_name: "AVANTY Authenticator",
        },
      ];
      return jsonResponse({
        id: MFA_FACTOR_ID,
        type: "totp",
        friendly_name: "AVANTY Authenticator",
        totp: {
          qr_code: "<svg xmlns='http://www.w3.org/2000/svg'></svg>",
          secret: "TOTP-SECRET-TEST-VALUE",
          uri: "otpauth://totp/AVANTY:test?secret=TOTP-SECRET-TEST-VALUE",
        },
      });
    }
    if (/\/auth\/v1\/factors\/[^/]+$/.test(url.pathname) && method === "DELETE") {
      mockFactors = [];
      return jsonResponse({ id: MFA_FACTOR_ID });
    }
    if (url.pathname.endsWith("/auth/v1/recover")) {
      return jsonResponse({});
    }
    if (url.pathname.endsWith("/auth/v1/logout")) {
      return new Response(null, { status: 204 });
    }
    if (url.pathname.endsWith("/auth/v1/user") && method === "PUT") {
      return jsonResponse({ id: USER_ID, email: "reader@example.com" });
    }
    if (url.pathname.endsWith("/auth/v1/user")) {
      return jsonResponse({ id: USER_ID, email: "reader@example.com", factors: mockFactors });
    }
    if (url.pathname.endsWith("/rest/v1/profiles")) {
      return jsonResponse([{ display_name: "Leitor de teste" }]);
    }
    if (url.pathname.endsWith("/rest/v1/user_roles")) {
      return jsonResponse([{ roles: { key: "reader" } }]);
    }
    return jsonResponse({ message: "unmocked test request" }, 500);
  });

  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  if (originalEnv.nodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = originalEnv.nodeEnv;
  if (originalEnv.url === undefined) delete process.env.AVANTY_SUPABASE_URL;
  else process.env.AVANTY_SUPABASE_URL = originalEnv.url;
  if (originalEnv.anonKey === undefined) delete process.env.AVANTY_SUPABASE_ANON_KEY;
  else process.env.AVANTY_SUPABASE_ANON_KEY = originalEnv.anonKey;
  if (originalEnv.cookieSecret === undefined) delete process.env.AVANTY_AUTH_COOKIE_SECRET;
  else process.env.AVANTY_AUTH_COOKIE_SECRET = originalEnv.cookieSecret;
  if (originalEnv.publicBaseUrl === undefined) delete process.env.AVANTY_PUBLIC_BASE_URL;
  else process.env.AVANTY_PUBLIC_BASE_URL = originalEnv.publicBaseUrl;
});

describe("server-managed Supabase authentication", () => {
  it("rejects a cross-origin login before calling Supabase", async () => {
    const request = new Request("https://avanty.test/api/v1/auth/login", {
      method: "POST",
      headers: { origin: "https://attacker.test", "content-type": "application/json" },
      body: JSON.stringify({ email: "reader@example.com", password: "long-enough-password" }),
    });

    const response = await handleLogin(request);
    const body = (await response.json()) as Record<string, unknown>;

    expect(response.status).toBe(403);
    expect(body.code).toBe("CSRF_ORIGIN_REJECTED");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("creates an encrypted HttpOnly session and never returns provider tokens", async () => {
    const request = authenticatedRequest("/api/v1/auth/login", {
      email: "reader@example.com",
      password: "long-enough-password",
    });

    const response = await handleLogin(request);
    const body = (await response.json()) as {
      authenticated: boolean;
      user: { email: string; displayName: string; role: string };
    };
    const cookie = response.headers.get("set-cookie") ?? "";
    const serialized = JSON.stringify(body);

    expect(response.status).toBe(200);
    expect(body.authenticated).toBe(true);
    expect(body.user).toEqual({
      id: USER_ID,
      email: "reader@example.com",
      displayName: "Leitor de teste",
      role: "reader",
      mfaFactors: [],
    });
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(serialized).not.toContain(ACCESS_TOKEN);
    expect(serialized).not.toContain(REFRESH_TOKEN);
    expect(cookie).not.toContain(ACCESS_TOKEN);
    expect(cookie).not.toContain(REFRESH_TOKEN);
  });

  it("fails closed if the server-side cookie secret is missing", async () => {
    delete process.env.AVANTY_AUTH_COOKIE_SECRET;
    const request = authenticatedRequest("/api/v1/auth/login", {
      email: "reader@example.com",
      password: "long-enough-password",
    });

    const response = await handleLogin(request);
    const body = (await response.json()) as Record<string, unknown>;

    expect(response.status).toBe(503);
    expect(body.code).toBe("AUTH_NOT_CONFIGURED");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("loads the profile and role from Supabase using the encrypted cookie", async () => {
    const request = new Request("https://avanty.test/api/v1/auth/session", {
      headers: { cookie: sessionCookie().split(";")[0] ?? "" },
    });

    const response = await handleSession(request);
    const body = (await response.json()) as {
      authenticated: boolean;
      user: { role: string; displayName: string };
    };

    expect(response.status).toBe(200);
    expect(body.authenticated).toBe(true);
    expect(body.user.role).toBe("reader");
    expect(body.user.displayName).toBe("Leitor de teste");
  });

  it("rotates a session when its access token is close to expiry", async () => {
    const request = new Request("https://avanty.test/api/v1/auth/session", {
      headers: { cookie: sessionCookie(Date.now() + 1_000).split(";")[0] ?? "" },
    });

    const response = await handleSession(request);
    const cookie = response.headers.get("set-cookie") ?? "";

    expect(response.status).toBe(200);
    expect(
      fetchMock.mock.calls.some(([input]) => {
        const url = new URL(input instanceof Request ? input.url : String(input));
        return url.searchParams.get("grant_type") === "refresh_token";
      }),
    ).toBe(true);
    expect(cookie).toContain("HttpOnly");
  });

  it("verifies a one-time email token hash and creates a server-side session", async () => {
    const request = authenticatedRequest("/api/v1/auth/verify", {
      tokenHash: "a-valid-one-time-token-hash-value",
      type: "email",
    });

    const response = await handleVerify(request);
    const body = (await response.json()) as {
      authenticated: boolean;
      verificationType: string;
    };

    expect(response.status).toBe(200);
    expect(body.authenticated).toBe(true);
    expect(body.verificationType).toBe("email");
    expect(response.headers.get("set-cookie")).toContain("HttpOnly");
  });

  it("returns an enumeration-safe recovery acknowledgement", async () => {
    const request = authenticatedRequest("/api/v1/auth/recover", {
      email: "reader@example.com",
    });

    const response = await handleRecovery(request);
    const body = (await response.json()) as { accepted: boolean; message: string };

    expect(response.status).toBe(202);
    expect(body.accepted).toBe(true);
    expect(body.message).not.toContain("reader@example.com");
    const recoveryCall = fetchMock.mock.calls.find(([input]) => {
      const url = new URL(input instanceof Request ? input.url : String(input));
      return url.pathname.endsWith("/auth/v1/recover");
    });
    expect(recoveryCall).toBeDefined();
  });

  it("updates a password only with a verified cookie session", async () => {
    const request = authenticatedRequest(
      "/api/v1/auth/password",
      { password: "new-long-password-at-least-12" },
      sessionCookie(),
    );

    const response = await handlePasswordUpdate(request);
    const body = (await response.json()) as { updated: boolean; user: { role: string } };

    expect(response.status).toBe(200);
    expect(body.updated).toBe(true);
    expect(body.user.role).toBe("reader");
    expect(
      fetchMock.mock.calls.some(([input, init]) => {
        const url = new URL(input instanceof Request ? input.url : String(input));
        return url.pathname.endsWith("/auth/v1/user") && init?.method === "PUT";
      }),
    ).toBe(true);
  });

  it("clears the local session cookie even when remote logout fails", async () => {
    fetchMock.mockRejectedValueOnce(new Error("provider unavailable"));
    const request = authenticatedRequest("/api/v1/auth/logout", {}, sessionCookie());

    const response = await handleLogout(request);
    const cookie = response.headers.get("set-cookie") ?? "";

    expect(response.status).toBe(204);
    expect(cookie).toContain("Max-Age=0");
    expect(cookie).toContain("HttpOnly");
  });

  it("starts social OAuth with an encrypted PKCE verifier and state cookie", async () => {
    const response = await handleOAuthStart(
      new Request("https://avanty.test/api/v1/auth/oauth/start?provider=google", {
        headers: { origin: "https://avanty.test" },
      }),
    );
    const location = new URL(response.headers.get("location") ?? "https://invalid.test");
    const redirectTo = new URL(location.searchParams.get("redirect_to") ?? "https://invalid.test");
    const cookies = response.headers.getSetCookie?.() ?? [response.headers.get("set-cookie") ?? ""];

    expect(response.status).toBe(302);
    expect(location.pathname).toBe("/auth/v1/authorize");
    expect(location.searchParams.get("provider")).toBe("google");
    expect(location.searchParams.get("code_challenge_method")).toBe("s256");
    expect(redirectTo.pathname).toBe("/api/v1/auth/oauth/callback");
    expect(redirectTo.searchParams.get("state")).toHaveLength(43);
    expect(cookies.some((cookie) => cookie.startsWith("avanty_oauth="))).toBe(true);
    expect(JSON.stringify(cookies)).not.toContain("code_verifier");
  });

  it("rejects an OAuth callback state mismatch without exchanging the code", async () => {
    const start = await handleOAuthStart(
      new Request("https://avanty.test/api/v1/auth/oauth/start?provider=github"),
    );
    const cookies = start.headers.getSetCookie?.() ?? [start.headers.get("set-cookie") ?? ""];
    const stateCookie = cookies.find((cookie) => cookie.startsWith("avanty_oauth=")) ?? "";
    const cookiePair = stateCookie.split(";")[0] ?? "";

    const response = await handleOAuthCallback(
      new Request(
        "https://avanty.test/api/v1/auth/oauth/callback?state=wrong-state&code=one-time-code",
        {
          headers: { cookie: cookiePair },
        },
      ),
    );

    expect(response.status).toBe(302);
    expect(
      new URL(response.headers.get("location") ?? "https://invalid.test").searchParams.get("oauth"),
    ).toBe("invalid");
    expect(fetchMock).toHaveBeenCalledTimes(0);
  });

  it("exchanges an OAuth PKCE callback and stores only the encrypted session cookie", async () => {
    const start = await handleOAuthStart(
      new Request("https://avanty.test/api/v1/auth/oauth/start?provider=github"),
    );
    const location = new URL(start.headers.get("location") ?? "https://invalid.test");
    const redirectTo = new URL(location.searchParams.get("redirect_to") ?? "https://invalid.test");
    const cookies = start.headers.getSetCookie?.() ?? [start.headers.get("set-cookie") ?? ""];
    const stateCookie = cookies.find((cookie) => cookie.startsWith("avanty_oauth=")) ?? "";

    const response = await handleOAuthCallback(
      new Request(
        "https://avanty.test/api/v1/auth/oauth/callback?state=" +
          encodeURIComponent(redirectTo.searchParams.get("state") ?? "") +
          "&code=one-time-provider-code",
        { headers: { cookie: stateCookie.split(";")[0] ?? "" } },
      ),
    );
    const allCookies = response.headers.getSetCookie?.() ?? [
      response.headers.get("set-cookie") ?? "",
    ];

    expect(response.status).toBe(302);
    expect(
      new URL(response.headers.get("location") ?? "https://invalid.test").searchParams.get("oauth"),
    ).toBe("success");
    expect(allCookies.some((cookie) => cookie.startsWith("avanty_session="))).toBe(true);
    expect(
      fetchMock.mock.calls.some(([input]) => {
        const url = new URL(input instanceof Request ? input.url : String(input));
        return url.searchParams.get("grant_type") === "pkce";
      }),
    ).toBe(true);
    expect(JSON.stringify(allCookies)).not.toContain(ACCESS_TOKEN);
    expect(JSON.stringify(allCookies)).not.toContain(REFRESH_TOKEN);
  });

  it("holds a TOTP-protected login in a short pending cookie until verification", async () => {
    mockFactors = [
      {
        id: MFA_FACTOR_ID,
        factor_type: "totp",
        status: "verified",
        friendly_name: "Meu autenticador",
      },
    ];

    const login = await handleLogin(
      authenticatedRequest("/api/v1/auth/login", {
        email: "reader@example.com",
        password: "long-enough-password",
      }),
    );
    const payload = (await login.json()) as { authenticated: boolean; mfaRequired: boolean };
    const cookies = login.headers.getSetCookie?.() ?? [login.headers.get("set-cookie") ?? ""];
    const pendingCookie = cookies.find((cookie) => cookie.startsWith("avanty_mfa_pending=")) ?? "";

    expect(login.status).toBe(202);
    expect(payload.authenticated).toBe(false);
    expect(payload.mfaRequired).toBe(true);
    expect(pendingCookie).toContain("HttpOnly");
    expect(cookies.some((cookie) => cookie.startsWith("avanty_session="))).toBe(true);

    const session = await handleSession(
      new Request("https://avanty.test/api/v1/auth/session", {
        headers: { cookie: pendingCookie.split(";")[0] ?? "" },
      }),
    );
    const state = (await session.json()) as { authenticated: boolean; mfaRequired: boolean };
    expect(state.authenticated).toBe(false);
    expect(state.mfaRequired).toBe(true);
  });

  it("promotes a pending login to a normal session only after TOTP challenge verification", async () => {
    mockFactors = [
      {
        id: MFA_FACTOR_ID,
        factor_type: "totp",
        status: "verified",
        friendly_name: "Meu autenticador",
      },
    ];

    const login = await handleLogin(
      authenticatedRequest("/api/v1/auth/login", {
        email: "reader@example.com",
        password: "long-enough-password",
      }),
    );
    const cookies = login.headers.getSetCookie?.() ?? [login.headers.get("set-cookie") ?? ""];
    const pendingCookie = cookies.find((cookie) => cookie.startsWith("avanty_mfa_pending=")) ?? "";

    const response = await handleMfaVerify(
      authenticatedRequest(
        "/api/v1/auth/mfa/verify",
        { factorId: MFA_FACTOR_ID, code: "123456" },
        pendingCookie,
      ),
    );
    const payload = (await response.json()) as { authenticated: boolean; user: { role: string } };
    const setCookies = response.headers.getSetCookie?.() ?? [
      response.headers.get("set-cookie") ?? "",
    ];

    expect(response.status).toBe(200);
    expect(payload.authenticated).toBe(true);
    expect(payload.user.role).toBe("reader");
    expect(
      setCookies.some(
        (cookie) => cookie.startsWith("avanty_session=") && !cookie.includes("Max-Age=0"),
      ),
    ).toBe(true);
    expect(
      setCookies.some(
        (cookie) => cookie.startsWith("avanty_mfa_pending=") && cookie.includes("Max-Age=0"),
      ),
    ).toBe(true);
  });

  it("requires TOTP before issuing a recovery session for MFA-protected accounts", async () => {
    mockFactors = [
      {
        id: MFA_FACTOR_ID,
        factor_type: "totp",
        status: "verified",
        friendly_name: "Meu autenticador",
      },
    ];

    const verification = await handleVerify(
      authenticatedRequest("/api/v1/auth/verify", {
        tokenHash: "a-valid-one-time-token-hash-value",
        type: "recovery",
      }),
    );
    const payload = (await verification.json()) as { authenticated: boolean; mfaRequired: boolean };
    const cookies = verification.headers.getSetCookie?.() ?? [
      verification.headers.get("set-cookie") ?? "",
    ];
    const pending = cookies.find((cookie) => cookie.startsWith("avanty_mfa_pending=")) ?? "";

    expect(verification.status).toBe(202);
    expect(payload.authenticated).toBe(false);
    expect(payload.mfaRequired).toBe(true);

    const mfa = await handleMfaVerify(
      authenticatedRequest(
        "/api/v1/auth/mfa/verify",
        {
          factorId: MFA_FACTOR_ID,
          code: "123456",
        },
        pending,
      ),
    );
    const mfaPayload = (await mfa.json()) as { passwordResetRequired: boolean };

    expect(mfaPayload.passwordResetRequired).toBe(true);
  });

  it("enrolls a TOTP authenticator and verifies it before activation", async () => {
    const enroll = await handleMfaEnroll(
      authenticatedRequest(
        "/api/v1/auth/mfa/enroll",
        {
          friendlyName: "Meu autenticador",
        },
        sessionCookie(),
      ),
    );
    const enrollPayload = (await enroll.json()) as {
      factor: { id: string; qrCode: string; secret: string };
    };

    expect(enroll.status).toBe(201);
    expect(enrollPayload.factor.id).toBe(MFA_FACTOR_ID);
    expect(enrollPayload.factor.qrCode).toContain("data:image/svg+xml");
    expect(enrollPayload.factor.secret).toBe("TOTP-SECRET-TEST-VALUE");

    const verify = await handleMfaEnrollVerify(
      authenticatedRequest(
        "/api/v1/auth/mfa/enroll-verify",
        {
          factorId: MFA_FACTOR_ID,
          code: "123456",
        },
        sessionCookie(),
      ),
    );
    const verifyPayload = (await verify.json()) as { enrolled: boolean };

    expect(verify.status).toBe(200);
    expect(verifyPayload.enrolled).toBe(true);
    expect(mockFactors[0]?.status).toBe("verified");
  });

  it("requires a fresh TOTP step-up before removing a verified factor", async () => {
    mockFactors = [
      {
        id: MFA_FACTOR_ID,
        factor_type: "totp",
        status: "verified",
        friendly_name: "Meu autenticador",
      },
    ];

    const response = await handleMfaRemove(
      authenticatedRequest(
        "/api/v1/auth/mfa/remove",
        {
          factorId: MFA_FACTOR_ID,
          code: "123456",
        },
        sessionCookie(),
      ),
    );
    const payload = (await response.json()) as { removed: boolean };

    expect(response.status).toBe(200);
    expect(payload.removed).toBe(true);
    expect(mockFactors).toHaveLength(0);
    expect(
      fetchMock.mock.calls.some(([input, init]) => {
        const url = new URL(input instanceof Request ? input.url : String(input));
        return (
          url.pathname.endsWith("/auth/v1/factors/" + MFA_FACTOR_ID) && init?.method === "DELETE"
        );
      }),
    ).toBe(true);
  });
});
