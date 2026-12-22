import { withAuthenticatedTransaction } from "../../db/client.js";
import { createProfileRepository, ProfileUpdateSchema } from "../../db/repositories/profiles.js";
import type { ProfileUpdateInput } from "../../db/repositories/profiles.js";
import {
  resolveVerifiedPrincipal,
  AuthPrincipalUnavailableError,
} from "../../src/server/auth/principal.js";
import { problemResponse } from "../../src/server/http/problem.js";
import { createVercelNodeHandler } from "../../src/server/http/vercel-node.js";

const MAX_BODY_BYTES = 8_192;

function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
      Pragma: "no-cache",
      Vary: "Cookie",
      "X-Content-Type-Options": "nosniff",
      ...extraHeaders,
    },
  });
}

function errorResponse(request: Request, title: string, status: number, code: string): Response {
  return problemResponse({
    title,
    status,
    code,
    instance: new URL(request.url).pathname,
    requestId: request.headers.get("x-vercel-id") ?? crypto.randomUUID(),
  });
}

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

async function readJson(request: Request): Promise<unknown | null> {
  const contentType = request.headers.get("content-type") ?? "";
  const mediaType = contentType.split(";")[0]?.trim().toLowerCase();
  if (mediaType !== "application/json") return null;

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) return null;

  const reader = request.body?.getReader();
  if (!reader) return null;

  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      totalBytes += value.byteLength;
      if (totalBytes > MAX_BODY_BYTES) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } catch {
    return null;
  }

  const bytes = new Uint8Array(totalBytes);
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

export async function handleProfile(request: Request): Promise<Response> {
  if (request.method !== "GET" && request.method !== "PATCH") {
    return errorResponse(request, "Method not allowed", 405, "METHOD_NOT_ALLOWED");
  }

  if (request.method === "PATCH" && !isSameOrigin(request)) {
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

  if (!principal) {
    return errorResponse(request, "Session required", 401, "AUTHENTICATION_REQUIRED");
  }

  let update: ProfileUpdateInput | undefined;
  if (request.method === "PATCH") {
    const parsed = ProfileUpdateSchema.safeParse(await readJson(request));
    if (!parsed.success) {
      return errorResponse(request, "Invalid profile update", 400, "VALIDATION_ERROR");
    }
    update = parsed.data;
    if (
      typeof update.avatarUrl === "string" &&
      update.avatarUrl.startsWith("storage://") &&
      !update.avatarUrl.startsWith(`storage://${principal.userId}/`)
    ) {
      return errorResponse(
        request,
        "Avatar object belongs to another account",
        403,
        "AVATAR_OWNER_MISMATCH",
      );
    }
  }

  try {
    const profile = await withAuthenticatedTransaction(
      { userId: principal.userId },
      async (transaction) => {
        const repository = createProfileRepository(transaction);
        return update
          ? repository.updateProfile(principal.userId, update)
          : repository.findByUserId(principal.userId);
      },
    );

    if (!profile) {
      return errorResponse(request, "Profile not found", 404, "PROFILE_NOT_FOUND");
    }

    return jsonResponse(
      { data: profile },
      200,
      principal.sessionCookie ? { "Set-Cookie": principal.sessionCookie } : {},
    );
  } catch {
    return errorResponse(
      request,
      "Profile service unavailable",
      503,
      "PROFILE_SERVICE_UNAVAILABLE",
    );
  }
}

export default createVercelNodeHandler(handleProfile);
