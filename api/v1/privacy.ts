import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { withAuthenticatedTransaction } from "../../db/client.js";
import { privacyConsents, privacyRequests } from "../../db/schema/operations.js";
import {
  AuthPrincipalUnavailableError,
  resolveVerifiedPrincipal,
} from "../../src/server/auth/principal.js";
import { problemResponse } from "../../src/server/http/problem.js";
import { createVercelNodeHandler } from "../../src/server/http/vercel-node.js";

const PrivacyInputSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("consent"),
    purpose: z.string().regex(/^[a-z][a-z0-9_.-]{1,79}$/),
    policyVersion: z.string().trim().min(1).max(40),
    granted: z.boolean(),
  }).strict(),
  z.object({
    type: z.literal("request"),
    requestType: z.enum(["export", "deletion"]),
  }).strict(),
]);

function failure(request: Request, title: string, status: number, code: string): Response {
  return problemResponse({
    title,
    status,
    code,
    instance: new URL(request.url).pathname,
    requestId: request.headers.get("x-vercel-id") ?? crypto.randomUUID(),
  });
}

function jsonResponse(body: unknown, status = 200, cookie?: string): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      ...(cookie ? { "Set-Cookie": cookie } : {}),
    },
  });
}

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

async function readJson(request: Request): Promise<unknown | null> {
  const mediaType = (request.headers.get("content-type") ?? "").split(";")[0]?.trim().toLowerCase();
  if (mediaType !== "application/json") return null;
  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > 4_096) return null;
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
      if (total > 4_096) {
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

export async function handlePrivacy(request: Request): Promise<Response> {
  if (request.method !== "GET" && request.method !== "POST") {
    return failure(request, "Method not allowed", 405, "METHOD_NOT_ALLOWED");
  }
  if (request.method === "POST" && !sameOrigin(request)) {
    return failure(request, "Cross-origin request rejected", 403, "CSRF_ORIGIN_REJECTED");
  }

  let principal;
  try {
    principal = await resolveVerifiedPrincipal(request);
  } catch (error) {
    if (error instanceof AuthPrincipalUnavailableError) {
      return failure(request, "Authentication unavailable", error.status, error.code);
    }
    return failure(request, "Authentication unavailable", 503, "AUTH_PROVIDER_UNAVAILABLE");
  }
  if (!principal) return failure(request, "Session required", 401, "AUTHENTICATION_REQUIRED");

  if (request.method === "GET") {
    try {
      const result = await withAuthenticatedTransaction({ userId: principal.userId }, async (transaction) => {
        const [consents, requests] = await Promise.all([
          transaction.select().from(privacyConsents)
            .where(eq(privacyConsents.userId, principal.userId))
            .orderBy(desc(privacyConsents.recordedAt)),
          transaction.select().from(privacyRequests)
            .where(eq(privacyRequests.userId, principal.userId))
            .orderBy(desc(privacyRequests.requestedAt)),
        ]);
        return { consents, requests };
      });
      return jsonResponse(result, 200, principal.sessionCookie);
    } catch {
      return failure(request, "Privacy records unavailable", 503, "PRIVACY_SERVICE_UNAVAILABLE");
    }
  }

  const input = PrivacyInputSchema.safeParse(await readJson(request));
  if (!input.success) return failure(request, "Invalid privacy request", 400, "VALIDATION_ERROR");

  try {
    const result = await withAuthenticatedTransaction({ userId: principal.userId }, async (transaction) => {
      if (input.data.type === "consent") {
        const [record] = await transaction.insert(privacyConsents).values({
          userId: principal.userId,
          purpose: input.data.purpose,
          policyVersion: input.data.policyVersion,
          granted: input.data.granted,
        }).returning();
        return { type: "consent" as const, record };
      }

      await transaction.insert(privacyRequests).values({
        userId: principal.userId,
        requestType: input.data.requestType,
      }).onConflictDoNothing();

      const [record] = await transaction.select().from(privacyRequests)
        import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { withAuthenticatedTransaction } from "../../db/client.js";
import { privacyConsents, privacyRequests } from "../../db/schema/operations.js";
import {
  AuthPrincipalUnavailableError,
  resolveVerifiedPrincipal,
} from "../../src/server/auth/principal.js";
import { problemResponse } from "../../src/server/http/problem.js";
import { createVercelNodeHandler } from "../../src/server/http/vercel-node.js";

const PrivacyInputSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("consent"),
    purpose: z.string().regex(/^[a-z][a-z0-9_.-]{1,79}$/),
    policyVersion: z.string().trim().min(1).max(40),
    granted: z.boolean(),
  }).strict(),
  z.object({
    type: z.literal("request"),
    requestType: z.enum(["export", "deletion"]),
  }).strict(),
]);

function failure(request: Request, title: string, status: number, code: string): Response {
  return problemResponse({
    title,
    status,
    code,
    instance: new URL(request.url).pathname,
    requestId: request.headers.get("x-vercel-id") ?? crypto.randomUUID(),
  });
}

function jsonResponse(body: unknown, status = 200, cookie?: string): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      ...(cookie ? { "Set-Cookie": cookie } : {}),
    },
  });
}

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

async function readJson(request: Request): Promise<unknown | null> {
  const mediaType = (request.headers.get("content-type") ?? "").split(";")[0]?.trim().toLowerCase();
  if (mediaType !== "application/json") return null;
  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > 4_096) return null;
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
      if (total > 4_096) {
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

export async function handlePrivacy(request: Request): Promise<Response> {
  if (request.method !== "GET" && request.method !== "POST") {
    return failure(request, "Method not allowed", 405, "METHOD_NOT_ALLOWED");
  }
  if (request.method === "POST" && !sameOrigin(request)) {
    return failure(request, "Cross-origin request rejected", 403, "CSRF_ORIGIN_REJECTED");
  }

  let principal;
  try {
    principal = await resolveVerifiedPrincipal(request);
  } catch (error) {
    if (error instanceof AuthPrincipalUnavailableError) {
      return failure(request, "Authentication unavailable", error.status, error.code);
    }
    return failure(request, "Authentication unavailable", 503, "AUTH_PROVIDER_UNAVAILABLE");
  }
  if (!principal) return failure(request, "Session required", 401, "AUTHENTICATION_REQUIRED");

  if (request.method === "GET") {
    try {
      const result = await withAuthenticatedTransaction({ userId: principal.userId }, async (transaction) => {
        const [consents, requests] = await Promise.all([
          transaction.select().from(privacyConsents)
            .where(eq(privacyConsents.userId, principal.userId))
            .orderBy(desc(privacyConsents.recordedAt)),
          transaction.select().from(privacyRequests)
            .where(eq(privacyRequests.userId, principal.userId))
            .orderBy(desc(privacyRequests.requestedAt)),
        ]);
        return { consents, requests };
      });
      return jsonResponse(result, 200, principal.sessionCookie);
    } catch {
      return failure(request, "Privacy records unavailable", 503, "PRIVACY_SERVICE_UNAVAILABLE");
    }
  }

  const input = PrivacyInputSchema.safeParse(await readJson(request));
  if (!input.success) return failure(request, "Invalid privacy request", 400, "VALIDATION_ERROR");

  try {
    const result = await withAuthenticatedTransaction({ userId: principal.userId }, async (transaction) => {
      if (input.data.type === "consent") {
        const [record] = await transaction.insert(privacyConsents).values({
          userId: principal.userId,
          purpose: input.data.purpose,
          policyVersion: input.data.policyVersion,
          granted: input.data.granted,
        }).returning();
        return { type: "consent" as const, record };
      }

      await transaction.insert(privacyRequests).values({
        userId: principal.userId,
        requestType: input.data.requestType,
      }).onConflictDoNothing();

      const [record] = await transaction.select().from(privacyRequests)
        .where(and(
          eq(privacyRequests.userId, principal.userId),
          eq(privacyRequests.requestType, input.data.requestType),
        ))
        .orderBy(desc(privacyRequests.requestedAt))
        .limit(1);
      return { type: "request" as const, record };
    });

    return jsonResponse(result, 201, principal.sessionCookie);
  } catch {
    return failure(request, "Privacy request could not be recorded", 409, "PRIVACY_REQUEST_REJECTED");
  }
}

export default createVercelNodeHandler(handlePrivacy);
