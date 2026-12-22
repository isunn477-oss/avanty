import { z } from "zod";
import { withAnonymousTransaction, withAuthenticatedTransaction } from "../../../db/client.js";
import { createCategory, listCategories } from "../../../db/repositories/content.js";
import { resolveAuthenticatedRequest } from "../../../src/server/auth/handlers.js";
import { hasCmsPermission } from "../../../src/server/cms/permissions.js";
import { cmsJson, cmsProblem, readCmsJson, sameOriginPost } from "../../../src/server/cms/http.js";

const CategorySchema = z.object({
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).nullable().optional(),
});

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method === "GET") {
      try {
        const items = await withAnonymousTransaction(listCategories);
        return cmsJson({ items });
      } catch {
        return cmsProblem(request, "Category query unavailable", 503, "CMS_DATABASE_UNAVAILABLE");
      }
    }

    if (request.method !== "POST") {
      return cmsProblem(request, "Method not allowed", 405, "METHOD_NOT_ALLOWED");
    }
    if (!sameOriginPost(request)) {
      return cmsProblem(request, "Cross-origin request rejected", 403, "CSRF_ORIGIN_REJECTED");
    }

    const input = CategorySchema.safeParse(await readCmsJson(request));
    if (!input.success) {
      return cmsProblem(request, "Invalid category payload", 400, "VALIDATION_ERROR");
    }

    let context;
    try {
      context = await resolveAuthenticatedRequest(request);
    } catch {
      return cmsProblem(request, "Authentication required", 401, "AUTHENTICATION_REQUIRED");
    }

    try {
      const category = await withAuthenticatedTransaction({ userId: context.user.id }, async (transaction) => {
        if (!(await hasCmsPermission(transaction, "content.update"))) return null;
        return createCategory(transaction, {
          slug: input.data.slug,
          name: input.data.name,
          description: input.data.description ?? null,
        });
      });
      if (!category) {
        return cmsProblem(request, "Permission denied", 403, "CONTENT_UPDATE_FORBIDDEN");
      }
      return cmsJson({ item: category }, 201, { "Set-Cookie": context.setCookie });
    } catch (error) {
      if (error && typeof error === "object" && "code" in error && error.code === "23505") {
        return cmsProblem(request, "Category slug already exists", 409, "CATEGORY_SLUG_CONFLICT");
      }
      return cmsProblem(request, "Could not create category", 503, "CMS_WRITE_UNAVAILABLE");
    }
  },
};
