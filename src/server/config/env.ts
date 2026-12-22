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
  capabilities: EnvironmentCapabilities;
}

const PUBLIC_PREFIXES = /^(NEXT_PUBLIC_|PUBLIC_|VITE_)/i;
const PRIVATE_MARKERS = /(SERVICE_ROLE|SECRET|ACCESS_TOKEN|PRIVATE_KEY|WEBHOOK_SECRET)/i;

function isPublicSecretKey(key: string): boolean {
  return PUBLIC_PREFIXES.test(key) && PRIVATE_MARKERS.test(key);
}

export function inspectEnvironment(source: Record<string, string | undefined>): EnvironmentReport {
  const parsed = EnvironmentSchema.safeParse(source);
  const issues: EnvironmentIssue[] = [];

  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      issues.push({
        key: issue.path.join(".") || "environment",
        code: issue.code,
        message: "Invalid environment configuration.",
      });
    }
  }

  const invalidPublicSecretKeys = Object.keys(source).filter(isPublicSecretKey);
  for (const key of invalidPublicSecretKeys) {
    issues.push({
      key,
      code: "public_secret_exposure",
      message: "A server-only credential must not use a public environment prefix.",
    });
  }

  const values = parsed.success ? parsed.data : undefined;
  const hasSupabaseUrl = Boolean(values?.AVANTY_SUPABASE_URL);
  const hasSupabaseAnonKey = Boolean(values?.AVANTY_SUPABASE_ANON_KEY);

  if (values && hasSupabaseUrl !== hasSupabaseAnonKey) {
    issues.push({
      key: "AVANTY_SUPABASE_URL",
      code: "incomplete_supabase_configuration",
      message: "The Supabase URL and public anon key must be configured together.",
    });
  }
  if (
    values &&
    hasSupabaseUrl &&
    hasSupabaseAnonKey &&
    !values.AVANTY_AUTH_COOKIE_SECRET
  ) {
    issues.push({
      key: "AVANTY_AUTH_COOKIE_SECRET",
      code: "missing_cookie_secret",
      message: "A server-only cookie encryption secret is required for authentication.",
    });
  }

  const supabaseConfigured =
    hasSupabaseUrl && hasSupabaseAnonKey && Boolean(values?.AVANTY_AUTH_COOKIE_SECRET);
  const paymentConfigured = Boolean(
    values?.MERCADO_PAGO_ACCESS_TOKEN && values.MERCADO_PAGO_WEBHOOK_SECRET,
  );

  return {
    valid: issues.length === 0,
    issues,
    capabilities: {
      authentication: supabaseConfigured,
      database: Boolean(values?.DATABASE_URL),
      payments: paymentConfigured,
      email: Boolean(values?.RESEND_API_KEY),
      ai: Boolean(values?.AI_GATEWAY_API_KEY),
      errorMonitoring: Boolean(values?.SENTRY_DSN),
    },
  };
}

