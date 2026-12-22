import { and, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { withAuthenticatedTransaction } from "../../db/client.js";
import { notifications } from "../../db/schema/notifications.js";
import {
  AuthPrincipalUnavailableError,
  resolveVerifiedPrincipal,
} from "../../src/server/auth/principal.js";
import { problemResponse } from "../../src/server/http/problem.js";
import { createVercelNodeHandler } from "../../src/server/http/vercel-node.js";

const MAX_BODY_BYTES = 8_192;
const UpdateSchema = z
  .object({
    ids: z.array(z.string().uuid()).min(1).max(50),
    read: z.boolean().default(true),
  })
  .strict()
  .superRefine((value, context) => {
    if (new Set(value.ids).size !== value.ids.length) {
      context.addIssue({
        code: "custom",
        path: ["ids"],
        message: "Notification IDs must be unique.",
      });
    }
  });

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

function errorResponse(
  request: Request,
  title: string,
  status: number,
  code: string,
): Response {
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
  const mediaType = (request.headers.get("content-type") ?? "")
    .split(";")[0]
    ?.trim()
    .toLowerCase();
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

function parseInteger(
  value: string | null,
  fallback: number,
  maximum: number,
): number | null {
  if (value === null) return fallback;
  if (!/^(0|[1-9]\d*)$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed <= maximum ? parsed : null;
}

export async function handleNotifications(request: Request): Promise<Response> {
  if (request.method !== "GET" && request.method !== "PATCH") {
    return errorResponse(request, "Method not allowed", 405, "METHOD_NOT_ALLOWED");
  }

  if (request.method === "PATCH" && !isSameOrigin(request)) {
    return errorResponse(request, "Cross-origin request rejected", 403, "CSRF_ORIGIN_REJECTED");
  }

  const url = new URL(request.url);
  const limit = parseInteger(url.searchParams.get("limit"), 20, 50);
  const offset = parseInteger(url.searchParams.get("offset"), 0, 5_000);
  const unreadOnlyParam = url.searchParams.get("unreadOnly");

  if (
    limit === null ||
    offset === null ||
    (unreadOnlyParam !== null && unreadOnlyParam !== "true" && unreadOnlyParam !== "false")
  ) {
    return errorResponse(request, "Invalid notification query", 400, "VALIDATION_ERROR");
  }

  const unreadOnly = unreadOnlyParam === "true";
  let update: z.infer<typeof UpdateSchema> | undefined;

  if (request.method === "PATCH") {
    const parsed = UpdateSchema.safeParse(await readJson(request));
    if (!parsed.success) {
      return errorResponse(request, "Invalid notification update", 400, "VALIDATION_ERROR");
    }
    update = parsed.data;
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

  try {
    if (request.method === "GET") {
      const result = await withAuthenticatedTransaction(
        { userId: principal.userId },
        async (transaction) => {
          const conditions = [eq(notifications.userId, principal.userId)];
          if (unreadOnly) conditions.push(isNull(notifications.readAt));

          const data = await transaction
            .select({
              id: notifications.id,
              type: notifications.type,
              title: notifications.title,
              body: notifications.body,
              href: notifications.href,
              metadata: notifications.metadata,
              readAt: notifications.readAt,
              createdAt: notifications.createdAt,
            })
            .from(notifications)
            .where(and(...conditions))
            .orderBy(desc(notifications.createdAt), desc(notifications.id))
            .limit(limit)
            .offset(offset);

          const unread = await transaction
            .select({ count: sql<number>`count(*)::int` })
            .from(notifications)
            .where(and(eq(notifications.userId, principal.userId), isNull(notifications.readAt)));

          return {
            data,
            pagination: { limit, offset, returned: data.length },
            unreadCount: unread[0]?.count ?? 0,
          };
        },
      );

      return jsonResponse(
        result,
        200,
        principal.sessionCookie ? { "Set-Cookie": principal.sessionCookie } : {},
      );
    }

    const updated = await withAuthenticatedTransaction(
      { userId: principal.userId },
      async (transaction) =>
        transaction
          .update(notifications)
          .set({ readAt: update!.read ? new Date() : null })
          .where(
            and(
              eq(notifications.userId, principal.userId),
              inArray(notifications.id, update!.ids),
            ),
          )
          .returning({ id: notifications.id }),
    );

    return jsonResponse(
      { updated: updated.length, read: update!.read },
      200,
      principal.sessionCookie ? { "Set-Cookie": principal.sessionCookie } : {},
    );
  } catch {
    return errorResponse(
      request,
      "Notification service unavailable",
      503,
      "NOTIFICATION_SERVICE_UNAVAILABLE",
    );
  }
}

export default createVercelNodeHandler(handleNotifications);
