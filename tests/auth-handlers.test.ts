import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  handleLogin,
  handleLogout,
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
const originalEnv = {
  nodeEnv: process.env.NODE_ENV,
  url: process.env.AVANTY_SUPABASE_URL,
  anonKey: process.env.AVANTY_SUPABASE_ANON_KEY,
  cookieSecret: process.env.AVANTY_AUTH_COOKIE_SECRET,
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

beforeEach(() => {
  process.env.NODE_ENV = "test";
  process.env.AVANTY_SUPABASE_URL = "https://avanty-test.supabase.co";
  process.env.AVANTY_SUPABASE_ANON_KEY = "test-anon-key";
  process.env.AVANTY_AUTH_COOKIE_SECRET = COOKIE_SECRET;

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
      return jsonResponse({ id: USER_ID, email: "reader@example.com" });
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
});
