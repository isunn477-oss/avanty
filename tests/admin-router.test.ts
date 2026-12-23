import { describe, expect, it } from "vitest";
import { ADMIN_ROUTE_PATHS, handleAdminRouter } from "../api/v1/admin.js";

describe("administration function router", () => {
  it("preserves both established administration endpoints", () => {
    expect(ADMIN_ROUTE_PATHS).toEqual([
      "/api/v1/admin/audit",
      "/api/v1/admin/orders",
    ]);
  });

  it("returns a structured 404 for an unknown administration route", async () => {
    const response = await handleAdminRouter(
      new Request("https://avanty.test/api/v1/admin?__avanty_admin_route=unknown"),
    );

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toMatchObject({
      status: 404,
      code: "ADMIN_ROUTE_NOT_FOUND",
      instance: "/api/v1/admin",
    });
  });

  it("restores the audit route path before dispatching its handler", async () => {
    const response = await handleAdminRouter(
      new Request("https://avanty.test/api/v1/admin?__avanty_admin_route=audit"),
    );

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({
      status: 401,
      code: "AUTHENTICATION_REQUIRED",
      instance: "/api/v1/admin/audit",
    });
  });

  it("restores the orders route path before dispatching its handler", async () => {
    const response = await handleAdminRouter(
      new Request("https://avanty.test/api/v1/admin?__avanty_admin_route=orders"),
    );

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({
      status: 401,
      code: "AUTHENTICATION_REQUIRED",
      instance: "/api/v1/admin/orders",
    });
  });
});
