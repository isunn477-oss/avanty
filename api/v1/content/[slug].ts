import { z } from "zod";
import { withAnonymousTransaction, withAuthenticatedTransaction } from "../../../db/client.js";
import { getContentBySlug, updateContent } from "../../../db/repositories/content.js";
import { resolveAuthenticatedRequest } from "../../../src/server/auth/handlers.js";
import { hasCmsPermission } from "../../../src/server/cms/permissions.js";
import { cmsJson, cmsProblem, readCmsJson, sameOriginPost } from "../../../src/server/cms/http.js";

const SlugSchema = z.string().min(2).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const UpdateSchema = z.object({
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
  title: z.string().trim().min(3).max(180).optional(),
  excerpt: z.string().trim().max(500).optional(),
  body: z.string().max(200_000).optional(),
  status: z.enum(["draft", "in_review", "published", "archived"]).optional(),
  locale: z.string().trim().min(2).max(12).optional(),
  categoryId: z.string().uuid().nullable().optional(),
  metaTitle: z.string().trim().max(180).nullable().optional(),
  metaDescription: z.string().trim().max(320).nullable().optional(),
  canonicalUrl: z.string().url().max(2048).nullable().optional(),
  changeNote: z.string().trim().max(500).nullable().optional(),
});

async function handleGet(request: Request, slugValue: string): Promise<Response> {
  const slug = SlugSchema.safeParse(slugValue);
  if (!slug.success) return cmsProblem(request, "Content not found", 404, "CONTENT_NOT_FOUND");

  const preview = new URL(request.url).searchParams.get("preview") === "1";
  if (!preview) {
    try {
      const record = await withAnonymousTransaction((transaction) =>
        getContentBySlug(transaction, slug.data),
      );
      if (!record || record.status !== "published") {
        return cmsProblem(request, "Content not found", 404, "CONTENT_NOT_FOUND");
      }
      return cmsJson({ item: record });
    } catch {
      return cmsProblem(request, "Content query unavailable", 503, "CMS_DATABASE_UNAVAILABLE");
    }
  }

  let context;
  try {
    context = await resolveAuthenticatedRequest(request);
  } catch {
    return cmsProblem(request, "Authentication required", 401, "AUTHENTICATION_REQUIRED");
  }

  try {
    const record = await withAuthenticatedTransaction({ userId: context.user.id }, (transaction) =>
      getContentBySlug(transaction, slug.data),
    );
    if (!record) return cmsProblem(request, "Content not found", 404, "CONTENT_NOT_FOUND");
    return cmsJson({ item: record, preview: true }, 200, { "Set-Cookie": context.setCookie });
  } catch {
    return cmsProblem(request, "Preview unavailable", 503, "CMS_DATABASE_UNAVAILABLE");
  }
}

async function handlePatch(request: Request, slugValue: string): Promise<Response> {
  if (!sameOriginPost(request)) {
    return cmsProblem(request, "Cross-origin request rejected", 403, "CSRF_ORIGIN_REJECTED");
  }
  const slug = SlugSchema.safeParse(slugValue);
  if (!slug.success) return cmsProblem(request, "Content not found", 404, "CONTENT_NOT_FOUND");

  const input = UpdateSchema.safeParse(await readCmsJson(request));
  if (!input.success || Object.keys(input.data ?? {}).length === 0) {
    return cmsProblem(request, "Invalid editorial changes", 400, "VALIDATION_ERROR");
  }

  let context;
  try {
    context = await resolveAuthenticatedRequest(request);
  } catch {
    return cmsProblem(request, "Authentication required", 401, "AUTHENTICATION_REQUIRED");
  }

  try {
    const result = await withAuthenticatedTransaction({ userId: context.user.id }, async (transaction) => {
      const current = await getContentBySlug(transaction, slug.data);
      if (!current) return { kind: "not-found" as const };
      const isOwnerDraft = current.authorId === context.user.id && current.status !== "published";
      const canUpdate = await hasCmsPermission(transaction, "content.update");
      if (!isOwnerDraft && !canUpdate) return { kind: "forbidden" as const };
      if (
        input.data.status === "published" ||
        input.data.status === "archived" ||
        (current.status === "published" && input.data.status !== undefined)
      ) {
        if (!(await hasCmsPermission(transaction, "content.publish"))) {
          return { kind: "publish-forbidden" as const };
        }
      }

      const updated = await updateContent(transaction, {
        id: current.id,
        changedBy: context.user.id,
        changeNote: input.data.changeNote ?? null,
        ...(input.data.title !== undefined ? { title: input.data.title } : {}),
        ...(input.data.slug !== undefined ? { slug: input.data.slug } : {}),
        ...(input.data.excerpt !== undefined ? { excerpt: input.data.excerpt } : {}),
        ...(input.data.body !== undefined ? { body: input.data.body } : {}),
        ...(input.data.status !== undefined ? { status: input.data.status } : {}),
        ...(input.data.locale !== undefined ? { locale: input.data.locale } : {}),
        ...(input.data.categoryId !== undefined ? { categoryId: input.data.categoryId } : {}),
        ...(input.data.metaTitle !== undefined ? { metaTitle: input.data.metaTitle } : {}),
        ...(input.data.metaDescription !== undefined
          ? { metaDescription: input.data.metaDescription }
          : {}),
        ...(input.data.canonicalUrl !== undefined ? { canonicalUrl: input.data.canonicalUrl } : {}),
      });
      return updated ? { kind: "updated" as const, item: updated } : { kind: "not-found" as const };
    });

    if (result.kind === "not-found") return cmsProblem(request, "Content not found", 404, "CONTENT_NOT_FOUND");
    if (result.kind === "forbidden") return cmsProblem(request, "Permission denied", 403, "CONTENT_UPDATE_FORBIDDEN");
    if (result.kind === "publish-forbidden") return cmsProblem(request, "Publication permission required", 403, "CONTENT_PUBLISH_FORBIDDEN");
    return cmsJson({ item: result.item }, 200, { "Set-Cookie": context.setCookie });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "23505") {
      return cmsProblem(request, "Slug already exists", 409, "CONTENT_SLUG_CONFLICT");
    }
    return cmsProblem(request, "Content update unavailable", 503, "CMS_WRITE_UNAVAILABLE");
  }
}

export default {
  async fetch(request: Request): Promise<Response> {
    const path = new URL(request.url).pathname.split("/").filter(Boolean);
    const slug = path[path.length - 1] ?? "";
    if (request.method === "GET") return handleGet(request, slug);
    if (request.method === "PATCH") return handlePatch(request, slug);
    return cmsProblem(request, "Method not allowed", 405, "METHOD_NOT_ALLOWED");
  },
};
