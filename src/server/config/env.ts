import { z } from "zod";

const optionalText = z.preprocess(
  (value: unknown) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().trim().min(1).optional(),
);

const optionalSecret = z.preprocess(
  (value: unknown) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().min(32).optional(),
);

const optionalUrl = z.preprocess(
  (value: unknown) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().url().optional(),
);

const EnvironmentSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("production"),
  AVANTY_PUBLIC_BASE_URL: optionalUrl,
  AVANTY_SUPABASE_URL: optionalUrl,
  AVANTY_SUPABASE_ANON_KEY: optionalText,
  AVANTY_AUTH_COOKIE_SECRET: optionalSecret,
  AVANTY_SUPABASE_SERVICE_ROLE_KEY: optionalText,
  DATABASE_URL: optionalUrl,
  DATABASE_MIGRATION_URL: optionalUrl,
  MERCADO_PAGO_ACCESS_TOKEN: optionalText,
  MERCADO_PAGO_WEBHOOK_SECRET: optionalText,
  RESEND_API_KEY: optionalText,
  AI_GATEWAY_API_KEY: optionalText,
  SENTRY_DSN: optionalUrl,
});

export interface EnvironmentIssue {
  key: string;
  code: string;
  message: string;
}

export interface EnvironmentCapabilities {
  authentication: boolean;
  database: boolean;
  payments: boolean;
  email: boolean;
  ai: boolean;
  errorMonitoring: boolean;
}

export interface EnvironmentReport {
  valid: boolean;
  issues: EnvironmentIssue[];
  capabilities: EnvironmentCapabiliֻǱ˞