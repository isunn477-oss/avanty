import { withAuthenticatedTransaction } from "../../../../../db/client.js";
import { getContentBySlug, listContentVersions } from "../../../../../db/repositories/content.js";
import { resolveAuthenticatedRequest } from "../../../../../src/server/auth/handlers.js";
import { cmsJson, cmsProblem } from "../../../../../src/server/cms/http.js";

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== "GET") {
      return cmsProblem(request, "Method not allowed", 405, "METHOD_NOT_ALLOWED");
    }
    const parts = new URL(request.url).pathname.split("/").filter(Boolean);
    const slug = parts[parts.length - 2] ?? "";

    let context;
    try {
      context = await resolveAuthenticatedRequest(request);
    } catch {
      return cmsProblem(request, "Authentication required", 401, "AUTHENTICATION_REQUIRED");
    }

    try {
      const result = await withAuthenticatedTransaction({ userId: context.user.id }, async (transaction) => {
        const record = await getContentBySlug(transaction, slug);
        if (!record) return null;
        return listContentVersions(transaction, record.id);
      });
      if (!result) return cmsProblem(request, "Content not found", 404, "CONTENT_NOT_FOUND");
      return cmsJson({ items: result }, 200, { "Set-Cookie": context.setCookie });
    } catch {
      return cmsProblem(request, "Version history unavailable", 503, "CMS_DATABASE_UNAVAILABLE");
    }
  },
};
