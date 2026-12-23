import { z } from "zod";
import {
  AuthPrincipalUnavailableError,
  resolveVerifiedPrincipal,
} from "../../src/server/auth/principal.js";
import { getSupabaseConfig, SupabaseRequestError } from "../../src/server/auth/supabase.js";
import { problemResponse } from "../../src/server/http/problem.js";
import { createVercelNodeHandler } from "../../src/server/http/vercel-node.js";

const BUCKET = "avanty-private";
const MAX_BODY_BYTES = 4_096;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const UploadIntentSchema = z
  .object({
    fileName: z.string().trim().min(1).max(128),
    contentType: z.enum(["image/jpeg", "image/png", "image/webp"]),
    size: z.number().int().positive().max(MAX_FILE_BYTES),
  })
  .strict();

const StorageResponseSchema = z
  .object({
    signedURL: z.string().min(1).optional(),
    signedUrl: z.string().min(1).optional(),
    token: z.string().min(1).optional(),
    path: z.string().min(1).optional(),
  })
  .refine((value) => Boolean(value.signedURL || value.signedUrl), {
    message: "Storage provider did not return a signed URL.",
  });

function errorResponse(request: Request, title: string, status: number, code: string): Response {
  return problemResponse({
    title,
    status,
    code,
    instance: new URL(request.url).pathname,
    requestId: request.headers.get("x-vercel-id") ?? crypto.randomUUID(),
  });
}

function jsonResponse(body: unknown, status = 200, cookie?: string): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
      Pragma: "no-cache",
      Vary: "Cookie",
      "X-Content-Type-Options": "nosniff",
      ...(cookie ? { "Set-Cookie": cookie } : {}),
    },
  });
}

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

async function readJson(request: Request): Promise<unknown | null> {
  const mediaType = (request.headers.get("content-type") ?? "").split(";")[0]?.trim().toLowerCase();
  if (mediaType !== "application/json") return null;
  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) return null;
  const reader = request.body?.getReader();
  if (!reader) return null;
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } catch {
    return null;
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try {
    return JSON.parse(new TextDecoder().decode(bytes)) as unknown;
  } catch {
    return null;
  }
}

function safePath(value: string, userId: string): boolean {
  if (value.length > 300 || value.startsWith("/") || value.includes("\\")) {
    return false;
  }
  for (const character of value) {
    const code = character.charCodeAt(0);
    if (code <= 31 || code === 127) return false;
  }
  const segments = value.split("/");
  return (
    segments.length === 2 &&
    segments[0] === userId &&
    segments[1] !== "" &&
    segments[1] !== "." &&
    segments[1] !== ".."
  );
}

function signedUrl(configUrl: string, value: string): string {
  const base = new URL(configUrl);
  const normalized = /^https:\/\//i.test(value)
    ? value
    : value.startsWith("/storage/v1/")
      ? value
      : value.startsWith("/")
        ? "/storage/v1" + value
        : "/storage/v1/" + value;
  const resolved = new URL(normalized, base);
  const localDevelopment =
    process.env.NODE_ENV !== "production" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(base.hostname);

  if (
    resolved.origin !== base.origin ||
    (resolved.protocol !== "https:" && !localDevelopment) ||
    !resolved.pathname.startsWith("/storage/v1/object/")
  ) {
    throw new SupabaseRequestError(502, "invalid_signed_storage_url");
  }
  return resolved.toString();
}

async function requestStorage(
  url: URL,
  anonKey: string,
  accessToken: string,
  body?: unknown,
): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${accessToken}`,
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(8_000),
    });
  } catch {
    throw new SupabaseRequestError(503, "storage_unavailable");
  }
  const payload: unknown = await response.json().catch(() => ({}));
  if (!response.ok) throw new SupabaseRequestError(response.status, "storage_request_failed");
  return payload;
}

export async function handleUploads(request: Request): Promise<Response> {
  if (request.method !== "POST" && request.method !== "GET") {
    return errorResponse(request, "Method not allowed", 405, "METHOD_NOT_ALLOWED");
  }
  if (request.method === "POST" && !sameOrigin(request)) {
    return errorResponse(request, "Cross-origin request rejected", 403, "CSRF_ORIGIN_REJECTED");
  }

  let principal;
  try {
    principal = await resolveVerifiedPrincipal(request);
  } catch (error) {
    if (error instanceof AuthPrincipalUnavailableError) {
      return errorResponse(request, "Authentication unavailable", error.status, error.code);
    }
    return errorResponse(request, "Authentication unavailable", 503, "AUTH_PROVIDER_UNAVAILABLE");
  }
  if (!principal) return errorResponse(request, "Session required", 401, "AUTHENTICATION_REQUIRED");

  let path: string;
  let providerPath: string;
  let requestedContentType: string | undefined;
  let body: unknown;
  let expiresIn: number;

  if (request.method === "POST") {
    const parsed = UploadIntentSchema.safeParse(await readJson(request));
    if (!parsed.success) {
      return errorResponse(request, "Invalid upload request", 400, "VALIDATION_ERROR");
    }
    requestedContentType = parsed.data.contentType;
    const extension = {
      "image/jpeg": "jpg",
      "image/png": "png",
      "image/webp": "webp",
    }[parsed.data.contentType];
    path = `${principal.userId}/${crypto.randomUUID()}.${extension}`;
    providerPath = `upload/sign/${BUCKET}/${path}`;
    body = undefined;
    expiresIn = 120;
  } else {
    path = new URL(request.url).searchParams.get("path") ?? "";
    if (!safePath(path, principal.userId)) {
      return errorResponse(request, "Invalid asset path", 400, "VALIDATION_ERROR");
    }
    providerPath = `sign/${BUCKET}/${path}`;
    body = { expiresIn: 300 };
    expiresIn = 300;
  }

  try {
    const config = getSupabaseConfig();
    const encodedPath = providerPath.split("/").map(encodeURIComponent).join("/");
    const providerPayload = await requestStorage(
      new URL(`/storage/v1/object/${encodedPath}`, config.url),
      config.anonKey,
      principal.session.accessToken,
      body,
    );
    const parsed = StorageResponseSchema.safeParse(providerPayload);
    if (!parsed.success) {
      return errorResponse(
        request,
        "Storage provider response invalid",
        502,
        "STORAGE_RESPONSE_INVALID",
      );
    }
    if (request.method === "POST" && !parsed.data.token) {
      return errorResponse(
        request,
        "Storage provider response invalid",
        502,
        "STORAGE_RESPONSE_INVALID",
      );
    }
    const rawUrl = parsed.data.signedURL ?? parsed.data.signedUrl!;
    return jsonResponse(
      {
        path,
        url: signedUrl(config.url, rawUrl),
        ...(request.method === "POST" && parsed.data.token ? { token: parsed.data.token } : {}),
        expiresIn,
        ...(request.method === "POST"
          ? { maxBytes: MAX_FILE_BYTES, contentType: requestedContentType }
          : {}),
      },
      200,
      principal.sessionCookie,
    );
  } catch (error) {
    if (error instanceof SupabaseRequestError && error.status === 401) {
      return errorResponse(request, "Session expired", 401, "SESSION_EXPIRED");
    }
    return errorResponse(request, "Private storage unavailable", 503, "STORAGE_UNAVAILABLE");
  }
}

export default createVercelNodeHandler(handleUploads);
