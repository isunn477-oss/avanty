import { afterEach, describe, expect, it } from "vitest";
import { getSupabaseConfig, SupabaseConfigurationError } from "../src/server/auth/supabase.js";

const originalNodeEnv = process.env.NODE_ENV;
const BASE_CONFIG = {
  AVANTY_SUPABASE_URL: "https://example.supabase.co",
  AVANTY_SUPABASE_ANON_KEY: "test-anon-key",
  AVANTY_AUTH_COOKIE_SECRET: "a-secure-test-cookie-secret-with-at-least-32-bytes",
};

afterEach(() => {
  if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = originalNodeEnv;
});

describe("Supabase server configuration", () => {
  it("accepts HTTPS project URLs in production", () => {
    process.env.NODE_ENV = "production";
    expect(getSupabaseConfig(BASE_CONFIG).url).toBe(BASE_CONFIG.AVANTY_SUPABASE_URL);
  });

  it("rejects HTTP project URLs in production", () => {
    process.env.NODE_ENV = "production";
    expect(() =>
      getSupabaseConfig({ ...BASE_CONFIG, AVANTY_SUPABASE_URL: "http://example.supabase.co" }),
    ).toThrow(SupabaseConfigurationError);
  });

  it("allows HTTP only for a local development host", () => {
    process.env.NODE_ENV = "development";
    expect(
      getSupabaseConfig({ ...BASE_CONFIG, AVANTY_SUPABASE_URL: "http://127.0.0.1:54321" }).url,
    ).toBe("http://127.0.0.1:54321");
  });

  it("rejects credentials and fragments in provider URLs", () => {
    process.env.NODE_ENV = "development";
    expect(() =>
      getSupabaseConfig({
        ...BASE_CONFIG,
        AVANTY_SUPABASE_URL: "https://user:password@example.supabase.co#token",
      }),
    ).toThrow(SupabaseConfigurationError);
  });
});
