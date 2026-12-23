import { z } from "zod";

const SupabaseUrlSchema = z
  .string()
  .url()
  .superRefine((value, context) => {
    const parsed = new URL(value);
    const localHost = ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname);
    const localDevelopmentHttp =
      process.env.NODE_ENV !== "production" && localHost && parsed.protocol === "http:";

    if (parsed.protocol !== "https:" && !localDevelopmentHttp) {
      context.addIssue({
        code: "custom",
        message: "Supabase must use HTTPS outside local development.",
      });
    }

    if (parsed.username || parsed.password || parsed.search || parsed.hash) {
      context.addIssue({
        code: "custom",
        message: "Supabase URL cannot contain credentials, query parameters or fragments.",
      });
    }
  });

const SupabaseConfigSchema = z.object({
  url: SupabaseUrlSchema,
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
        : typeof object.error_code === "string"
          ? object.error_code
          : undefined;
    throw new SupabaseRequestError(response.status, code);
  }
  return payload;
}

export async function supabaseAuthRequest<T>(
  config: SupabaseConfig,
  path: string,
  options: {
    method?: "GET" | "POST" | "PUT" | "DELETE";
    body?: unknown;
    accessToken?: string;
  } = {},
): Promise<T> {
  const headers = new Headers({
    apikey: config.anonKey,
    Accept: "application/json",
  });

  if (options.body !== undefined) headers.set("Content-Type", "application/json");
  if (options.accessToken) {
    headers.set("Authorization", `Bearer ${options.accessToken}`);
  }

  let response: Response;
  try {
    response = await fetch(new URL(`/auth/v1/${path}`, config.url), {
      method: options.method ?? "POST",
      headers,
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
      signal: AbortSignal.timeout(8_000),
    });
  } catch {
    throw new SupabaseRequestError(503, "provider_unavailable");
  }

  return (await parseProviderResponse(response)) as T;
}

export async function supabaseRestRequest<T>(
  config: SupabaseConfig,
  path: string,
  accessToken: string,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(new URL(`/rest/v1/${path}`, config.url), {
      method: "GET",
      headers: {
        apikey: config.anonKey,
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(8_000),
    });
  } catch {
    throw new SupabaseRequestError(503, "provider_unavailable");
  }

  return (await parseProviderResponse(response)) as T;
}


export async function supabaseRpcRequest<T>(
  config: SupabaseConfig,
  functionName: string,
  body: unknown,
  accessToken: string,
): Promise<T> {
  if (!/^[a-z][a-z0-9_]{1,63}$/.test(functionName)) {
    throw new SupabaseConfigurationError();
  }

  let response: Response;
  try {
    response = await fetch(new URL("/rest/v1/rpc/" + functionName, config.url), {
      method: "POST",
      headers: {
        apikey: config.anonKey,
        Authorization: "Bearer " + accessToken,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new SupabaseRequestError(503, "provider_unavailable");
  }

  return (await parseProviderResponse(response)) as T;
}

export async function supabaseServiceRpcRequest<T>(
  functionName: string,
  body: unknown,
  source: Record<string, string | undefined> = process.env,
): Promise<T> {
  if (!/^[a-z][a-z0-9_]{1,63}$/.test(functionName)) {
    throw new SupabaseConfigurationError();
  }

  const baseUrl = source.AVANTY_SUPABASE_URL;
  const serviceRoleKey = source.AVANTY_SUPABASE_SERVICE_ROLE_KEY;
  if (!baseUrl || !serviceRoleKey) throw new SupabaseConfigurationError();

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(baseUrl);
  } catch {
    throw new SupabaseConfigurationError();
  }
  if (parsedUrl.protocol !== "https:") throw new SupabaseConfigurationError();

  let response: Response;
  try {
    response = await fetch(new URL("/rest/v1/rpc/" + functionName, parsedUrl), {
      method: "POST",
      headers: {
        apikey: serviceRoleKey,
        Authorization: "Bearer " + serviceRoleKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new SupabaseRequestError(503, "provider_unavailable");
  }

  return (await parseProviderResponse(response)) as T;
}
