import { z } from "zod";
import { withAuthenticatedTransaction } from "../../../../../db/client.js";
import { getContentBySlug, updateContent } from "../../../../../db/repositories/content.js";
import { resolveAuthenticatedRequest } from "../../../../../src/server/auth/handlers.js";
import { hasCmsPermission } from "../../../../../src/server/cms/permissions.js";
import { cmsJson, cmsProblem, readCmsJson, sameOriginPost } from "../../../../../src/server/cms/http.js";

const PublishSchema = z.object({
  changeNote: z.string().trim().max(500).nullable().optional(),
});

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== "POST") {
      return cmsProblem(request, "Method not allowed", 405, "METHOD_NOT_ALLOWED");
    }
    if (!sameOriginPost(request)) {
      return cmsProblem(request, "Cross-origin request rejected", 403, "CSRF_ORIGIN_REJECTED");
    }

    const parts = new URL(request.url).pathname.split("/").filter(Boolean);
    const slug = parts[parts.length - 2] ?? "";
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      return cmsProblem(request, "Content not found", 404, "CONTENT_NOT_FOUND");
    }
    const input = PublishSchema.safeParse(await readCmsJson(request) ?? {});
    if (!input.success) {
      return cmsProblem(request, "Invalid publication payload", 400, "VALIDATION_ERROR");
    }

    let context;
    try {
      context = await resolveAuthenticatedRequest(request);
    } catch {
      return cmsProblem(request, "Authentication required", 401, "AUTHENTICATION_REQUIRED");
    }

    try {
      const result = await withAuthenticatedTransaction({ userId: context.user.id }, async (transaction) => {
        if (!(await hasCmsPermission(transaction, "content.publish"))) {
          return { kind: "forbidden" as const };
        }
        const current = await getContentBySlug(transaction, slug);
        if (!current) return { kind: "not-found" as const };
        if (current.status === "published") return { kind: "already-published" as const };
        const updated = await updateContent(transaction, {
          id: current.id,
          changedBy: context.user.id,
          changeNote: input.data.changeNote ?? "Publicação editorial",
          status: "published",
        });
        return updated ? { kind: "published" as const, item: updated } : { kind: "not-found" as const };
      });

      if (result.kind === "forbidden") return cmsProblem(request, "Publication permission required", 403, "CONTENT_PUBLISH_FORBIDDEN");
      if (result.kind === "not-found") return cmsProblem(request, "Content not found", 404, "CONTENT_NOT_FOUND");
      if (result.kind === "already-published") return cmsProblem(request, "Content is already published", 409, "CONTENT_ALREADY_PUBLISHED");
      return cmsJson({ item: result.item }, 200, { "Set-Cookie": context.setCookie });
    } catch {
      return cmsProblem(request, "Publication failed", 503, "CMS_PUBLISH_UNAVAILABLE");
    }
  },
};
