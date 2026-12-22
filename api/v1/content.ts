import { and, asc, desc, eq } from "drizzle-orm";
import { sql } from "drizzle-orm";
import { z } from "zod";
import { withAnonymousTransaction, withAuthenticatedTransaction } from "../../db/client.js";
import { editorialContent } from "../../db/schema/editorial.js";
import {
  resolveVerifiedPrincipal,
  AuthPrincipalUnavailableError,
} from "../../src/server/auth/principal.js";
import { problemResponse } from "../../src/server/http/problem.js";
import { createVercelNodeHandler } from "../../src/server/http/vercel-node.js";

const ContentTypeSchema = z.enum([
  "essay",
  "thinker",
  "theory",
  "concept",
  "event",
  "institution",
  "document",
  "relation",
]);
const StatusSchema = z.enum(["draft", "review", "published", "archived"]);
const SlugSchema = z
  .string()
  .trim()
  .min(1)
  .max(180)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);

const CreateSchema = z.object({
  slug: SlugSchema,
  contentType: ContentTypeSchema,
  locale: z
    .string()
    .trim()
    .regex(/^[a-z]{2}(-[A-Z]{2})?$/)
    .max(12)
    .default("pt-BR"),
  title: z.string().trim().min(1).max(240),
  summary: z.string().trim().max(1_200).default(""),
  bodyMarkdown: z.string().max(250_000).default(""),
});

const UpdateSchema = z.object({
  id: z.string().uuid(),
  slug: SlugSchema.optional(),
  contentType: ContentTypeSchema.optional(),
  locale: z
    .string()
    .trim()
    .regex(/^[a-z]{2}(-[A-Z]{2})?$/)
    .max(12)
    .optional(),
  title: z.string().trim().min(1).max(240).optional(),
  summary: z.string().trim().max(1_200).optional(),
  bodyMarkdown: z.string().max(250_000).optional(),
  status: StatusSchema.optional(),
  changeNote: z.string().trim().max(500).optional(),
});

const MAX_BODY_BYTES = 256_000;

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
      Pragma: "no-cache",
      "X-Content-Type-Options": "nosniff",
      ...headers,
    },
  });
}

function errorResponse(
  request: Request,
  title: string,
  status: number,
  code: string,
  detail?: string,
): Response {
  return problemResponse({
    title,
    status,
    code,
    ...(detail ? { detail } : {}),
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
  if (contentType.split(";")[0]?.trim().toLowerCase() !== "application/json") return null;

  const length = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(length) && length > MAX_BODY_BYTES) return null;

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

async function hasPermission(
  transaction: Parameters<Parameters<typeof withAuthenticatedTransaction>[1]>[0],
  permission: string,
): Promise<boolean> {
  const result = await transaction.execute(
    sql<{ allowed: boolean }>`select public.has_permission(${permission}) as allowed`,
  );
  return result[0]?.allowed === true;
}

function databaseFailure(request: Request, error: unknown): Response {
  if (error instanceof AuthPrincipalUnavailableError) {
    return errorResponse(request, "Authentication required", error.status, error.code);
  }

  if (error && typeof error === "object" && "code" in error) {
    const code = String(error.code);
    if (code === "23505") {
      return errorResponse(request, "Slug already exists", 409, "CONTENT_SLUG_CONFLICT");
    }
    if (code === "23514" || code === "22P02") {
      return errorResponse(request, "Invalid editorial data", 400, "CONTENT_CONSTRAINT_FAILED");
    }
    if (code === "42501") {
      return errorResponse(request, "Permission denied", 403, "CONTENT_PERMISSION_DENIED");
    }
  }

  return errorResponse(
    request,
    "Editorial service unavailable",
    503,
    "CONTENT_SERVICE_UNAVAILABLE",
    "The database or identity service is not configured or did not complete the request.",
  );
}

async function getPrincipal(request: Request) {
  try {
    return await resolveVerifiedPrincipal(request);
  } catch (error) {
    if (error instanceof AuthPrincipalUnavailableError && error.status === 401) return null;
    throw error;
  }
}

export async function handleContent(request: Request): Promise<Response> {
  const url = new URL(request.url);

  if (request.method === "GET") {
    const principal = await getPrincipal(request).catch((error) => {
      throw error;
    });
    const requestedStatus = url.searchParams.get("status");
    if (requestedStatus && !StatusSchema.safeParse(requestedStatus).success) {
      return errorResponse(request, "Invalid content status", 400, "VALIDATION_ERROR");
    }

    const type = url.searchParams.get("type");
    if (type && !ContentTypeSchema.safeParse(type).success) {
      return errorResponse(request, "Invalid content type", 400, "VALIDATION_ERROR");
    }

    const limitValue = Number(url.searchParams.get("limit") ?? "20");
    const offsetValue = Number(url.searchParams.get("offset") ?? "0");
    if (!Number.isInteger(limitValue) || limitValue < 1 || limitValue > 100) {
      return errorResponse(request, "Invalid page size", 400, "VALIDATION_ERROR");
    }
    if (!Number.isInteger(offsetValue) || offsetValue < 0 || offsetValue > 10_000) {
      return errorResponse(request, "Invalid pagination offset", 400, "VALIDATION_ERROR");
    }

    try {
      const query = async (
        transaction: Parameters<Parameters<typeof withAuthenticatedTransaction>[1]>[0],
      ) => {
        const conditions = [
          requestedStatus
            ? eq(editorialContent.status, StatusSchema.parse(requestedStatus))
            : eq(editorialContent.status, "published"),
          type ? eq(editorialContent.contentType, ContentTypeSchema.parse(type)) : undefined,
          url.searchParams.get("locale")
            ? eq(editorialContent.locale, url.searchParams.get("locale")!)
            : undefined,
          url.searchParams.get("slug")
            ? eq(editorialContent.slug, url.searchParams.get("slug")!)
            : undefined,
        ].filter(Boolean);

        if (url.searchParams.has("slug")) {
          const rows = await transaction
            .select()
            .from(editorialContent)
            .where(and(...conditions))
            .limit(1);
          if (!rows[0])
            return errorResponse(request, "Content not found", 404, "CONTENT_NOT_FOUND");
          return jsonResponse(
            { data: rows[0] },
            200,
            principal?.sessionCookie ? { "Set-Cookie": principal.sessionCookie } : {},
          );
        }

        const rows = await transaction
          .select({
            id: editorialContent.id,
            slug: editorialContent.slug,
            contentType: editorialContent.contentType,
            locale: editorialContent.locale,
            title: editorialContent.title,
            summary: editorialContent.summary,
            status: editorialContent.status,
            publishedAt: editorialContent.publishedAt,
            updatedAt: editorialContent.updatedAt,
          })
          .from(editorialContent)
          .where(and(...conditions))
          .orderBy(desc(editorialContent.publishedAt), asc(editorialContent.title))
          .limit(limitValue)
          .offset(offsetValue);

        return jsonResponse(
          {
            data: rows,
            pagination: { limit: limitValue, offset: offsetValue, returned: rows.length },
          },
          200,
          principal?.sessionCookie ? { "Set-Cookie": principal.sessionCookie } : {},
        );
      };

      return principal
        ? await withAuthenticatedTransaction({ userId: principal.userId }, query)
        : await withAnonymousTransaction(query);
    } catch (error) {
      return databaseFailure(request, error);
    }
  }

  if (request.method !== "POST" && request.method !== "PUT") {
    return errorResponse(request, "Method not allowed", 405, "METHOD_NOT_ALLOWED");
  }
  if (!isSameOrigin(request)) {
    return errorResponse(request, "Cross-origin request rejected", 403, "CSRF_ORIGIN_REJECTED");
  }

  let principal;
  try {
    principal = await resolveVerifiedPrincipal(request);
  } catch (error) {
    return databaseFailure(request, error);
  }
  if (!principal) {
    return errorResponse(request, "Session required", 401, "AUTHENTICATION_REQUIRED");
  }

  const body = await readJson(request);
  if (!body) {
    return errorResponse(request, "Invalid JSON payload", 400, "INVALID_JSON");
  }

  if (request.method === "POST") {
    const input = CreateSchema.safeParse(body);
    if (!input.success) {
      return errorResponse(request, "Invalid editorial content", 400, "VALIDATION_ERROR");
    }

    try {
      const created = await withAuthenticatedTransaction(
        { userId: principal.userId },
        async (transaction) => {
          if (!(await hasPermission(transaction, "content.create"))) return null;
          const rows = await transaction
            .insert(editorialContent)
            .values({
              ...input.data,
              status: "draft",
              createdBy: principal.userId,
              updatedBy: principal.userId,
            })
            .returning();
          return rows[0] ?? null;
        },
      );

      if (!created)
        return errorResponse(request, "Permission denied", 403, "CONTENT_PERMISSION_DENIED");
      return jsonResponse(
        { data: created },
        201,
        principal.sessionCookie ? { "Set-Cookie": principal.sessionCookie } : {},
      );
    } catch (error) {
      return databaseFailure(request, error);
    }
  }

  const input = UpdateSchema.safeParse(body);
  if (!input.success) {
    return errorResponse(request, "Invalid editorial update", 400, "VALIDATION_ERROR");
  }
  const { id, status, changeNote, ...fields } = input.data;
  if (Object.keys(fields).length === 0 && status === undefined) {
    return errorResponse(request, "No changes supplied", 400, "EMPTY_UPDATE");
  }

  try {
    const updated = await withAuthenticatedTransaction(
      { userId: principal.userId },
      async (transaction) => {
        if (!(await hasPermission(transaction, "content.update"))) return null;
        if (changeNote) {
          await transaction.execute(
            sql`select set_config('avanty.editorial_change_note', ${changeNote}, true)`,
          );
        }
        if (status === "published" && !(await hasPermission(transaction, "content.publish")))
          return null;
        if (status === "archived" && !(await hasPermission(transaction, "content.delete")))
          return null;

        const rows = await transaction
          .update(editorialContent)
          .set({ ...fields, ...(status ? { status } : {}), updatedBy: principal.userId })
          .where(eq(editorialContent.id, id))
          .returning();
        return rows[0] ?? null;
      },
    );

    if (!updated)
      return errorResponse(
        request,
        "Content not found or permission denied",
        404,
        "CONTENT_NOT_FOUND_OR_FORBIDDEN",
      );
    return jsonResponse(
      { data: updated },
      200,
      principal.sessionCookie ? { "Set-Cookie": principal.sessionCookie } : {},
    );
  } catch (error) {
    return databaseFailure(request, error);
  }
}

export default createVercelNodeHandler(handleContent);
