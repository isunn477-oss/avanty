import { describe, expect, it } from "vitest";
import { inspectEnvironment, publicAuthConfiguration } from "../src/server/config/env.js";

describe("environment inspection", () => {
  it("allows optional providers to remain unconfigured in sandbox mode", () => {
    const report = inspectEnvironment({ NODE_ENV: "test" });

    expect(report.valid).toBe(true);
    expect(report.capabilities).toEqual({
      authentication: false,
      database: false,
      payments: false,
      email: false,
      ai: false,
      errorMonitoring: false,
    });
  });

  it("rejects malformed service URLs without returning submitted values", () => {
    const report = inspectEnvironment({
      AVANTY_SUPABASE_URL: "not-a-url",
      AVANTY_SUPABASE_ANON_KEY: "public-example-key",
    });

    expect(report.valid).toBe(false);
    expect(report.issues.some((issue) => issue.key === "AVANTY_SUPABASE_URL")).toBe(true);
    expect(JSON.stringify(report)).not.toContain("public-example-key");
  });

  it("rejects incomplete Supabase public configuration", () => {
    const report = inspectEnvironment({
      AVANTY_SUPABASE_URL: "https://example.supabase.co",
    });

    expect(report.valid).toBe(false);
    expect(report.issues[0]?.code).toBe("incomplete_supabase_configuration");
  });

  it("rejects service credentials under public environment prefixes", () => {
    const report = inspectEnvironment({
      NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY: "do-not-expose",
    });

    expect(report.valid).toBe(false);
    expect(report.issues.some((issue) => issue.code === "public_secret_exposure")).toBe(true);
    expect(JSON.stringify(report)).not.toContain("do-not-expose");
  });

  it("does not treat the privileged migration URL as a runtime database connection", () => {
    const report = inspectEnvironment({
      DATABASE_MIGRATION_URL: "postgresql://migration-owner:private@db.example:5432/postgres",
    });

    expect(report.valid).toBe(true);
    expect(report.capabilities.database).toBe(false);
    expect(JSON.stringify(report)).not.toContain("private");
  });

  it("exports only explicitly public authentication values", () => {
    const config = publicAuthConfiguration({
      AVANTY_SUPABASE_URL: "https://example.supabase.co",
      AVANTY_SUPABASE_ANON_KEY: "public-anon-key",
      AVANTY_SUPABASE_SERVICE_ROLE_KEY: "server-only-service-role",
    });

    expect(config).toEqual({
      supabaseUrl: "https://example.supabase.co",
      anonKey: "public-anon-key",
    });
    expect(JSON.stringify(config)).not.toContain("server-only-service-role");
  });
});
