import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  resolveVerifiedPrincipal: vi.fn(),
  withAuthenticatedTransaction: vi.fn(),
}));

vi.mock("../src/server/auth/principal.js", () => ({
  AuthPrincipalUnavailableError: class AuthPrincipalUnavailableError extends Error {
    constructor(
      readonly status: 401 | 503,
      readonly code: string,
    ) {
      super(code);
    }
  },
  resolveVerifiedPrincipal: mocks.resolveVerifiedPrincipal,
}));

vi.mock("../db/client.js", () => ({
  withAuthenticatedTransaction: mocks.withAuthenticatedTransaction,
}));

import { handleNotifications } from "../api/v1/notifications.js";

beforeEach(() => {
  mocks.resolveVerifiedPrincipal.mockReset();
  mocks.withAuthenticatedTransaction.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("notifications API request boundary", () => {
  it("rejects unsupported methods before resolving a session", async () => {
    const response = await handleNotifications(
      new Request("https://avanty.test/api/v1/notifications", { method: "POST" }),
    );

    expect(response.status).toBe(405);
    expect(response.headers.get("content-type")).toContain("application/problem+json");
    expect(mocks.resolveVerifiedPrincipal).not.toHaveBeenCalled();
  });

  it("rejects cross-origin read-state changes before resolving a session", async () => {
    const response = await handleNotifications(
      new Request("https://avanty.test/api/v1/notifications", {
        method: "PATCH",
        headers: {
          origin: "https://attacker.test",
          "content-type": "application/json",
        },
        body: JSON.stringify({ ids: ["00000000-0000-4000-8000-000000000001"] }),
      }),
    );

    expect(response.status).toBe(403);
    expect(mocks.resolveVerifiedPrincipal).not.toHaveBeenCalled();
    expect(mocks.withAuthenticatedTransaction).not.toHaveBeenCalled();
  });

  it("rejects invalid pagination before touching authentication or the database", async () => {
    const response = await handleNotifications(
      new Request("https://avanty.test/api/v1/notifications?limit=999"),
    );

    expect(response.status).toBe(400);
    expect(mocks.resolveVerifiedPrincipal).not.toHaveBeenCalled();
    expect(mocks.withAuthenticatedTransaction).not.toHaveBeenCalled();
  });

  it("rejects malformed read-state payloads before touching the database", async () => {
    const response = await handleNotifications(
      new Request("https://avanty.test/api/v1/notifications", {
        method: "PATCH",
        headers: {
          origin: "https://avanty.test",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          ids: ["00000000-0000-4000-8000-000000000001"],
          read: true,
          userId: "00000000-0000-4000-8000-000000000002",
        }),
      }),
    );

    expect(response.status).toBe(400);
    expect(mocks.resolveVerifiedPrincipal).not.toHaveBeenCalled();
    expect(mocks.withAuthenticatedTransaction).not.toHaveBeenCalled();
  });

  it("requires a verified session before accessing an inbox", async () => {
    mocks.resolveVerifiedPrincipal.mockResolvedValue(null);

    const response = await handleNotifications(
      new Request("https://avanty.test/api/v1/notifications"),
    );

    expect(response.status).toBe(401);
    expect(mocks.resolveVerifiedPrincipal).toHaveBeenCalledOnce();
    expect(mocks.withAuthenticatedTransaction).not.toHaveBeenCalled();
  });
});
