import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  createSessionCookie,
  openSession,
  readSessionCookie,
  sealSession,
} from "../src/server/auth/session.js";

const SECRET = "test-only-session-secret-with-more-than-32-bytes";
const originalNodeEnv = process.env.NODE_ENV;
const originalCookieSecret = process.env.AVANTY_AUTH_COOKIE_SECRET;

const sampleSession = {
  accessToken: "access-token-sensitive-value",
  refreshToken: "refresh-token-sensitive-value",
  expiresAt: Date.now() + 60_000,
};

beforeEach(() => {
  process.env.NODE_ENV = "test";
  process.env.AVANTY_AUTH_COOKIE_SECRET = SECRET;
});

afterEach(() => {
  if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = originalNodeEnv;

  if (originalCookieSecret === undefined) delete process.env.AVANTY_AUTH_COOKIE_SECRET;
  else process.env.AVANTY_AUTH_COOKIE_SECRET = originalCookieSecret;
});

describe("encrypted server-side auth sessions", () => {
  it("encrypts access and refresh tokens instead of serializing them into the cookie", () => {
    const sealed = sealSession(sampleSession, SECRET);

    expect(sealed).not.toContain(sampleSession.accessToken);
    expect(sealed).not.toContain(sampleSession.refreshToken);
    expect(openSession(sealed, SECRET)).toEqual(sampleSession);
  });

  it("rejects a tampered authenticated-encryption payload", () => {
    const sealed = sealSession(sampleSession, SECRET);
    const [version, iv, tag, encrypted] = sealed.split(".");
    const changedCiphertext = (encrypted?.[0] === "A" ? "B" : "A") + (encrypted?.slice(1) ?? "");
    const tampered = [version, iv, tag, changedCiphertext].join(".");

    expect(openSession(tampered, SECRET)).toBeNull();
  });

  it("rejects cookies encrypted with a different server secret", () => {
    const sealed = sealSession(sampleSession, SECRET);

    expect(openSession(sealed, "a-different-session-secret-with-32-bytes")).toBeNull();
  });

  it("sets HttpOnly, SameSite and a root path, without exposing bearer tokens", () => {
    const cookie = createSessionCookie(sampleSession);

    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).toContain("Path=/");
    expect(cookie).not.toContain(sampleSession.accessToken);
    expect(cookie).not.toContain(sampleSession.refreshToken);
    expect(cookie).not.toContain("Domain=");
  });

  it("uses a Secure host-only cookie in production", () => {
    process.env.NODE_ENV = "production";
    const cookie = createSessionCookie(sampleSession);

    expect(cookie.startsWith("__Host-avanty_session=")).toBe(true);
    expect(cookie).toContain("Secure");
    expect(cookie).not.toContain("Domain=");
  });

  it("reads the encrypted cookie and returns only the server-side session object", () => {
    const cookie = createSessionCookie(sampleSession).split(";")[0];
    const request = new Request("https://avanty.test/conta/", {
      headers: { cookie: cookie ?? "" },
    });

    expect(readSessionCookie(request)).toEqual(sampleSession);
  });
});
