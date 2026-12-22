import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  resolveVerifiedPrincipal: vi.fn(),
  getSupabaseConfig: vi.fn(),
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

vi.mock("../src/server/auth/supabase.js", () => ({
  SupabaseRequestError: class SupabaseRequestError extends Error {
    constructor(
      readonly status: number,
      readonly providerCode?: string,
    ) {
      super("Storage provider request failed.");
    }
  },
  getSupabaseConfig: mocks.getSupabaseConfig,
}));

import { handleUploads } from "../api/v1/uploads.js";

const USER_ID = "00000000-0000-4000-8000-000000000001";

beforeEach(() => {
  mocks.resolveVerifiedPrincipal.mockReset();
  mocks.getSupabaseConfig.mockReset();
  mocks.resolveVerifiedPrincipal.mockResolvedValue({
    userId: USER_ID,
    session: {
      accessToken: "verified-access-token",
      refreshToken: "refresh",
      expiresAt: Date.now() + 60_000,
    },
  });
  mocks.getSupabaseConfig.mockReturnValue({
    url: "https://project.supabase.co",
    anonKey: "public-anon-key",
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("private upload API", () => {
  it("rejects cross-origin upload intents before provider access", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await handleUploads(
      new Request("https://avanty.test/api/v1/uploads", {
        method: "POST",
        headers: { origin: "https://attacker.test", "content-type": "application/json" },
        body: JSON.stringify({ fileName: "avatar.png", contentType: "image/png", size: 100 }),
      }),
    );

    expect(response.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects unsupported MIME types and oversized files", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const unsupported = await handleUploads(
      new Request("https://avanty.test/api/v1/uploads", {
        method: "POST",
        headers: { origin: "https://avanty.test", "content-type": "application/json" },
        body: JSON.stringify({ fileName: "payload.svg", contentType: "image/svg+xml", size: 100 }),
      }),
    );
    const oversized = await handleUploads(
      new Request("https://avanty.test/api/v1/uploads", {
        method: "POST",
        headers: { origin: "https://avanty.test", "content-type": "application/json" },
        body: JSON.stringify({ fileName: "large.png", contentType: "image/png", size: 5_242_881 }),
      }),
    );

    expect(unsupported.status).toBe(400);
    expect(oversized.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("creates a short-lived upload URL scoped to the authenticated user's UUID folder", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          signedURL: "/object/upload/sign/avanty-private/signed-object",
          token: "single-use-upload-token",
          path: USER_ID + "/generated.webp",
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const response = await handleUploads(
      new Request("https://avanty.test/api/v1/uploads", {
        method: "POST",
        headers: { origin: "https://avanty.test", "content-type": "application/json" },
        body: JSON.stringify({ fileName: "portrait.webp", contentType: "image/webp", size: 2048 }),
      }),
    );
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.path).toMatch(new RegExp("^" + USER_ID + "/[0-9a-f-]+\\.webp$"));
    expect(payload.url).toBe(
      "https://project.supabase.co/storage/v1/object/upload/sign/avanty-private/signed-object",
    );
    expect(payload.expiresIn).toBe(120);
    expect(payload.maxBytes).toBe(5_242_880);
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0]?.[0].toString()).toContain(
      "/storage/v1/object/upload/sign/avanty-private/",
    );
    expect(fetchMock.mock.calls[0]?.[1].headers.Authorization).toBe("Bearer verified-access-token");
  });

  it("refuses download URLs for paths belonging to another account", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await handleUploads(
      new Request(
        "https://avanty.test/api/v1/uploads?path=00000000-0000-4000-8000-000000000002/private.png",
      ),
    );

    expect(response.status).toBe(400);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("creates a five-minute signed download URL for the account's own object", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          signedURL: "/object/sign/avanty-private/" + USER_ID + "/portrait.png?token=short-lived",
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    const path = USER_ID + "/portrait.png";
    const response = await handleUploads(
      new Request("https://avanty.test/api/v1/uploads?path=" + encodeURIComponent(path)),
    );
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload.url).toBe(
      "https://project.supabase.co/storage/v1/object/sign/avanty-private/" +
        USER_ID +
        "/portrait.png?token=short-lived",
    );
    expect(payload.expiresIn).toBe(300);
    expect(JSON.parse(fetchMock.mock.calls[0]?.[1].body)).toEqual({ expiresIn: 300 });
  });
});
