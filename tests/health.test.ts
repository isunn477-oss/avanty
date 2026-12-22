import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../db/client.js", () => ({
  probeDatabase: vi.fn(),
}));

import { probeDatabase } from "../db/client.js";
import { handleHealth } from "../api/v1/health.js";

beforeEach(() => {
  vi.stubEnv("DATABASE_URL", "");
  vi.mocked(probeDatabase).mockResolvedValue(false);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.mocked(probeDatabase).mockReset();
});

describe("API health endpoint", () => {
  it("returns limited readiness without an external database and never exposes environment values", async () => {
    const request = new Request("https://avanty.test/api/v1/health");
    const response = await handleHealth(request);
    const body = (await response.json()) as Record<string, unknown>;

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store, max-age=0");
    expect(body.service).toBe("avanty-api");
    expect(body.apiVersion).toBe("v1");
    expect(body.status).toBe("ok");
    expect(body.readiness).toBe("limited");
    expect(body).toHaveProperty("capabilities");
    expect(body).toHaveProperty("configurationIssues");
    expect(body).not.toHaveProperty("environment");
    expect(probeDatabase).not.toHaveBeenCalled();
  });

  it("reports ready only after a configured database responds to the probe", async () => {
    vi.stubEnv("DATABASE_URL", "postgres://avanty:secret@localhost:5432/avanty");
    vi.mocked(probeDatabase).mockResolvedValue(true);

    const response = await handleHealth(
      new Request("https://avanty.test/api/v1/health"),
    );
    const body = (await response.json()) as {
      readiness: string;
      capabilities: { database: boolean };
      serviceIssues: unknown[];
    };

    expect(body.readiness).toBe("ready");
    expect(body.capabilities.database).toBe(true);
    expect(body.serviceIssues).toEqual([]);
    expect(probeDatabase).toHaveBeenCalledOnce();
  });

  it("keeps liveness available but reports limited readiness when the database is unreachable", async () => {
    vi.stubEnv("DATABASE_URL", "postgres://avanty:secret@localhost:5432/avanty");
    vi.mocked(probeDatabase).mockResolvedValue(false);

    const response = await handleHealth(
      new Request("https://avanty.test/api/v1/health"),
    );
    const body = (await response.json()) as {
      readiness: string;
      capabilities: { database: boolean };
      serviceIssues: Array<{ key: string; code: string }>;
    };

    expect(response.status).toBe(200);
    expect(body.readiness).toBe("limited");
    expect(body.capabilities.database).toBe(false);
    expect(body.serviceIssues).toEqual([
      { key: "database", code: "database_unavailable" },
    ]);
  });

  it("rejects methods outside GET and HEAD with a problem response", async () => {
    const request = new Request("https://avanty.test/api/v1/health", { method: "POST" });
    const response = await handleHealth(request);
    const body = (await response.json()) as Record<string, unknown>;

    expect(response.status).toBe(405);
    expect(response.headers.get("content-type")).toContain("application/problem+json");
    expect(body.code).toBe("METHOD_NOT_ALLOWED");
  });

  it("supports HEAD without returning a response body", async () => {
    const request = new Request("https://avanty.test/api/v1/health", { method: "HEAD" });
    const response = await handleHealth(request);

    expect(response.status).toBe(200);
    expect(await response.text()).toBe("");
    expect(probeDatabase).not.toHaveBeenCalled();
  });
});
