import { describe, expect, it } from "vitest";
import healthHandler from "../api/v1/health.js";

describe("API health endpoint", () => {
  it("returns an uncached readiness document without exposing environment values", async () => {
    const request = new Request("https://avanty.test/api/v1/health");
    const response = await healthHandler.fetch(request);
    const body = (await response.json()) as Record<string, unknown>;

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store, max-age=0");
    expect(body.service).toBe("avanty-api");
    expect(body.apiVersion).toBe("v1");
    expect(body.status).toBe("ok");
    expect(body).toHaveProperty("capabilities");
    expect(body).toHaveProperty("configurationIssues");
    expect(body).not.toHaveProperty("environment");
  });

  it("rejects methods outside GET and HEAD with a problem response", async () => {
    const request = new Request("https://avanty.test/api/v1/health", { method: "POST" });
    const response = await healthHandler.fetch(request);
    const body = (await response.json()) as Record<string, unknown>;

    expect(response.status).toBe(405);
    expect(response.headers.get("content-type")).toContain("application/problem+json");
    expect(body.code).toBe("METHOD_NOT_ALLOWED");
  });

  it("supports HEAD without returning a response body", async () => {
    const request = new Request("https://avanty.test/api/v1/health", { method: "HEAD" });
    const response = await healthHandler.fetch(request);

    expect(response.status).toBe(200);
    expect(await response.text()).toBe("");
  });
});
