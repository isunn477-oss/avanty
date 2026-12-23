import { describe, expect, it } from "vitest";
import { AUTH_ROUTE_PATHS, handleAuthRouter } from "../api/v1/auth.js";

describe("authentication function router", () => {
  it("preserves every established authentication endpoint", () => {
    expect(AUTH_ROUTE_PATHS).toEqual([
      "/api/v1/auth/login",
      "/api/v1/auth/logout",
      "/api/v1/auth/mfa/enroll-verify",
      "/api/v1/auth/mfa/enroll",
      "/api/v1/auth/mfa/factors",
      "/api/v1/auth/mfa/remove",
      "/api/v1/auth/mfa/verify",
      "/api/v1/auth/oauth/callback",
      "/api/v1/auth/oauth/start",
      "/api/v1/auth/password",
      "/api/v1/auth/recover",
      "/api/v1/auth/session",
      "/api/v1/auth/signup",
      "/api/v1/auth/verify",
    ]);
  });

  it("returns a structured 404 for an unknown authentication route", async () => {
    const response = await handleAuthRouter(
      new Request("https://avanty.test/api/v1/auth?__avanty_auth_route=unknown"),
    );

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toMatchObject({
      status: 404,
      code: "AUTH_ROUTE_NOT_FOUND",
      instance: "/api/v1/auth/unknown",
    });
  });

  it("restores the public route path before dispatching the handler", async () => {
    const response = await handleAuthRouter(
      new Request("https://avanty.test/api/v1/auth?__avanty_auth_route=logout", {
        method: "POST",
      }),
    );

    expect(response.status).toBe(403);
    await expect(response.json()).resolves.toMatchObject({
      status: 403,
      code: "CSRF_ORIGIN_REJECTED",
      instance: "/api/v1/auth/logout",
    });
  });
});
