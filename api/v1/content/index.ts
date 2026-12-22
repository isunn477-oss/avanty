import { z } from "zod";
import { withAnonymousTransaction, withAuthenticatedTransaction } from "../../../db/client.js";
import { createContent, listContent } from "../../../db/repositories/content.js";
import { resolveAuthenticatedRequest } from "../../../src/server/auth/handlers.js";
import { hasCmsPermission } from "../../../src/server/cms/permissions.js";
import { cmsJson, cmsProblem, readCmsJson, sameOriginPost } from "../../../src/server/cms/http.js";

const StatusSchema = z.enum(["draft", "in_review", "published", "archived", "all"]);
const CreateSchema = z.object({
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().trim().min(3).max(180),
  excerpt: z.string().trim().max(500).default(""),
  body: z.string().max(200_000).default(""),
  locale: z.string().trim().min(2).max(12).default("pt-BR"),
  categoryId: z.string().uuid().nullable().optional(),
  metaTitle: z.string().trim().max(180).nullable().optional(),
  metaDescription: z.string().trim().max(320).nullable().optional(),
  canonicalUrl: z.string().url().max(2048).nullable().optional(),
});

function pagination(url: URL) {
  const limit = Math.min(50, Math.max(1, Number(url.searchParams.get("limit") ?? "20") || 20));
  const offset = Math.min(10_000, Math.max(0, Number(url.searchParams.get("offset") ?? "0") || 0));
  return { limit, offset };
}

async function handleGet(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const rawStatus = url.searchParams.get("status");
  const status = rawStatus ? StatusSchema.safeParse(rawStatus) : { success: true as const, data: "published" as const };
  if (!status.success) {
    return cmsProblem(request, "Invalid content status", 400, "VALIDATION_ERROR");
  }
  const search = (url.searchParams.get("q") ?? "").trim().slice(0, 100);
  const { limit, offset } = pagination(url);
  const options = {
    ...(status.data !== "all" ? { status: status.data } : {}),
    ...(search ? { search } : {}),
    limit,
    offset,
  };

  if (status.data === "published") {
    const records = await withAnonymousTransaction((transaction) =>
      listContent(transaction, options),
    );
    return cmsJson({ items: records, limit, offset });
  }

  let context;
  try {
    context = await resolveAuthenticatedRequest(request);
  } catch {
    return cmsProblem(request, "Authentication required", 401, "AUTHENTICATION_REQUIRED");
  }

  try {
    const records = await withAuthenticatedTransaction({ userId: context.user.id }, (transaction) =>
      listContent(transaction, options),
    );
    return cmsJson(
      { items: records, limit, offset },
      200,
      { "Set-Cookie": context.setCookie },
    );
  } catch {
    return cmsProblem(request, "Content query unavailable", 503, "CMS_DATABASE_UNAVAILABLE");
  }
}

async function handleCreate(request: Request): Promise<Response> {
  if (!sameOriginPost(request)) {
    return cmsProblem(request, "Cross-origin request rejected", 403, "CSRF_ORIGIN_REJECTED");
  }

  const body = await readCmsJson(request);
  const input = CreateSchema.safeParse(body);
  if (!input.success) {
    return cmsProblem(
      request,
      "Invalid editorial payload",
      400,
      "VALIDATION_ERROR",
      "Review the title, slug, body and SEO fields.",
    );
  }

  let context;
  try {
    context = await resolveAuthenticatedRequest(request);
  } catch {
    return cmsProblem(request, "Authentication required", 401, "AUTHENTICATION_REQUIRED");
  }

  try {
    const result = await withAuthenticatedTransaction({ userId: context.user.id }, async (transaction) => {
      if (!(await hasCmsPermission(transaction, "content.create"))) return null;
      return createContent(transaction, {
        slug: input.data.slug,
        title: input.data.title,
        excerpt: input.data.excerpt,
        body: input.data.body,
        locale: input.data.locale,
        categoryId: input.data.categoryId ?? null,
        authorId: context.user.id,
        metaTitle: input.data.metaTitle ?? null,
        metaDescription: input.data.metaDescription ?? null,
        canonicalUrl: input.data.canonicalUrl ?? null,
      });
    });

    if (!result) {
      return cmsProblem(request, "Permission denied", 403, "CONTENT_CREATE_FORBIDDEN");
    }

    return cmsJson(
      { item: result },
      201,
      { "Set-Cookie": context.setCookie },
    );
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "23505") {
      return cmsProblem(request, "Slug already exists", 409, "CONTENT_SLUG_CONFLICT");
    }
    if (error && typeof error === "object" && "code" in error && error.code === "23503") {
      return cmsProblem(request, "Category not found", 422, "CONTENT_CATEGORY_INVALID");
    }
    return cmsProblem(request, "Could not create content", 503, "CMS_WRITE_UNAVAILABLE");
  }
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method === "GET") return handleGet(request);
    if (request.method === "POST") return handleCreate(request);
    return cmsProblem(request, "Method not allowed", 405, "METHOD_NOT_ALLOWED");
  },
};
