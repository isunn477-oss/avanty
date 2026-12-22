import { z } from "zod";

const SupabaseConfigSchema = z.object({
  url: z.string().url(),
  anonKey: z.string().min(1),
  cookieSecret: z.string().min(32),
});

export interface SupabaseConfig {
  url: string;
  anonKey: string;
}

export class SupabaseConfigurationError extends Error {
  constructor() {
    super("Supabase authentication is not configured.");
    this.name = "SupabaseConfigurationError";
  }
}

export class SupabaseRequestError extends Error {
  constructor(
    readonly status: number,
    readonly providerCode: string | undefined,
  ) {
    super("The identity provider rejected or could not complete the request.");
    this.name = "SupabaseRequestError";
  }
}

export function getSupabaseConfig(
  source: Record<string, string | undefined> = process.env,
): SupabaseConfig {
  const parsed = SupabaseConfigSchema.safeParse({
    url: source.AVANTY_SUPABASE_URL,
    anonKey: source.AVANTY_SUPABASE_ANON_KEY,
    cookieSecret: source.AVANTY_AUTH_COOKIE_SECRET,
  });

  if (!parsed.success) throw new SupabaseConfigurationError();
  return { url: parsed.data.url, anonKey: parsed.data.anonKey };
}

async function parseProviderResponse(response: Response): Promise<unknown> {
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    const object =
      payload && typeof payload === "object" ? (payload as Record<string, unknown>) : {};
    const code =
      typeof object.code === "string"
        ? object.code
        : typeof object.errֻǱ˞