import { sql } from "drizzle-orm";
import { z } from "zod";
import { withAnonymousTransaction } from "../../db/client.js";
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

const SearchParamsSchema = z.object({
  query: z.string().trim().min(2).max(100),
  type: ContentTypeSchema.optional(),
  locale: z
    .string()
    .trim()
    .regex(/^[a-z]{2}(-[A-Z]{2})?$/)
    .max(12)
    .optional(),
  limit: z.number().int().min(1).max(50),
  offset: z.number().int().min(0).max(5_000),
});

interface SearchRow {
  id: string;
  slug: string;
  content_type: string;
  locale: string;
  title: string;
  summary: string;
  published_at: Date | string;
  relevance: number | string;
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

function jsonResponse(body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "public, max-age=30, stale-while-revalidate=60",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function handleSearch(request: Request): Promise<Response> {
  if (request.method !== "GET") {
    return errorResponse(request, "Method not allowed", 405, "METHOD_NOT_ALLOWED");
  }

  const params = new URL(request.url).searchParams;
  const parsed = SearchParamsSchema.safeParse({
    query: params.get("q") ?? "",
    type: params.get("type") || undefined,
    locale: params.get("locale") || undefined,
    limit: Number(params.get("limit") ?? "20"),
    offset: Number(params.get("offset") ?? "0"),
  });

  if (!parsed.success) {
    return errorResponse(request, "Invalid search parameters", 400, "VALIDATION_ERROR");
  }

  const { query, type, locale, limit, offset } = parsed.data;

  try {
    const rows = await withAnonymousTransaction(async (transaction) =>
      transaction.execute(sql<SearchRow>`
        WITH terms AS (
          SELECT plainto_tsquery('simple', ${query}) AS tsquery
        )
        SELECT
          content.id,
          content.slug,
          content.content_type,
          content.locale,
          content.title,
          content.summary,
          content.published_at,
          ts_rank_cd(content.search_document, terms.tsquery) AS relevance
        FROM public.editorial_content AS content
        CROSS JOIN terms
        WHERE content.status = 'published'
          AND content.search_document @@ terms.tsquery
          AND (${type === undefined} OR content.content_type = ${type ?? ""})
          AND (${locale === undefined} OR content.locale = ${locale ?? ""})
        ORDER BY relevance DESC, content.published_at DESC, content.title ASC
        LIMIT ${limit + 1}
        OFFSET ${offset}
      `),
    );

    const hasMore = rows.length > limit;
    const data = rows.slice(0, limit).map((row) => ({
      id: row.id,
      slug: row.slug,
      contentType: row.content_type,
      locale: row.locale,
      title: row.title,
      summary: row.summary,
      publishedAt:
        row.published_at instanceof Date ? row.published_at.toISOString() : row.published_at,
      relevance: Number(row.relevance),
    }));

    return jsonResponse({
      data,
      query,
      pagination: { limit, offset, returned: data.length, hasMore },
    });
  } catch {
    return errorResponse(request, "Search service unavailable", 503, "SEARCH_SERVICE_UNAVAILABLE");
  }
}

export default createVercelNodeHandler(handleSearch);
