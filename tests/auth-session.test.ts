import { afterEach, describe, expect, it } from "vitest";
import {
  clearSessionCookie,
  createSessionCookie,
  openSession,
  readSessionCookie,
  sealSession,
  type AuthSession,
} from "../src/server/auth/session.js";

const SECRET = "avanty-test-cookie-secret-with-at-least-32-bytes";
const SESSION: AuthSession = {
  accessToken: "provider-access-token-value",
  refreshToken: "provider-refresh-token-value",
  expiresAt: Date.now() + 60_000,
};

const originalNodeEnv = process.env.NODE_ENV;
const originalSecret = process.env.AVANTY_AUTH_COOKIE_SECRET;

afterEach(() => {
  if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = originalNodeEnv;

  if (originalSecret === undefined) delete process.env.AVANTY_AUTH_COOKIE_SECRET;
  else process.env.AVANTY_AUTH_COOKIE_SECRET = originalSecret;
});

describe("encrypted authentication sessions", () => {
  it("encrypts and authenticates the session payload", () => {
    const sealed = sealSession(SESSION, SECRET);

    expect(sealed).not.toContain(SESSION.accessToken);
    expect(sealed).not.toContain(SESSION.refreshToken);
    expect(openSession(sealed, SECRET)).toEqual(SESSION);
  });

  it("rejects a modified or malformed encrypted session", () => {
    const sealed = sealSession(SESSION, SECRET);
    const altered = sealed.slice(0, -1) + (sealed.endsWith("a") ? "b" : "a");

    expect(openSession(altered, SECRET)).toBeNull();
    expect(openSession("not-a-session", SECRET)).toBeNull();
  });

  it("requires a sufficiently long server-side encryption secret", () => {
    expect(() => sealSession(SESSION, "short")).toThrow(
      "The authentication cookie encryption secret is not configured.",
    );
  });

  it("uses a Secure, HttpOnly, SameSite cookie with the production Host prefix", () => {
    process.env.NODE_ENV = "production";
    process.env.AVANTY_AUTH_COOKIE_SECRET = SECRET;

    const cookie = createSessionCookie(SESSION);

    expect(cookie).toContain("__Host-avanty_session=");
    expect(cookie).toContain("Path=/");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("Secure");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Max-Age=2592000");
    expect(cookie).not.toContain(SESSION.accessToken);
    expect(cookie).not.toContain(SESSION.refreshToken);

    const cookiePair = cookie.split(";")[0] ?? "";
    const request = new Request("https://avanty.test/conta/", {
      headers: { cookie: cookiePair },
    });

    expect(readSessionCookie(request)).toEqual(SESSION);
  });

  it("expires the production session cookie on local sign-out", () => {
    process.env.NODE_ENV = "production";

    const cookie = clearSessionCookie();

    expect(cookie).toContain("__Host-avanty_session=");
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("Secure");
    expect(cookie).toContain("Max-Age=0");
    expect(cookie).toContain("Expires=Thu, 01 Jan 1970 00:00:00 GMT");
  });
});
