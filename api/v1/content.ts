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
      "Cache-Control": "no-store, max-a...[truncated]