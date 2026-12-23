import { describe, expect, it } from "vitest";
import { problemResponse } from "../src/server/http/problem.js";

describe("problem responses", () => {
  it("returns RFC-style JSON with no-store security headers", async () => {
    const response = problemResponse({
      title: "Invalid request",
      status: 422,
      code: "VALIDATION_ERROR",
      requestId: "request-test-1",
    });
    const body = (await response.json()) as Record<string, unknown>;

    expect(response.status).toBe(422);
    expect(response.headers.get("content-type")).toContain("application/problem+json");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(body.title).toBe("Invalid request");
    expect(body.status).toBe(422);
    expect(body.code).toBe("VALIDATION_ERROR");
  });

  it("bounds invalid status values to the HTTP error range", async () => {
    const response = problemResponse({ title: "Bad status", status: 200 });
    const body = (await response.json()) as Record<string, unknown>;

    expect(response.status).toBe(400);
    expect(body.status).toBe(400);
  });
});
