import { and, asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { withAnonymousTransaction, withAuthenticatedTransaction } from "../../db/client.js";
import { cartItems, carts, productVariants, products } from "../../db/schema/commerce.js";
import {
  AuthPrincipalUnavailableError,
  resolveVerifiedPrincipal,
} from "../../src/server/auth/principal.js";
import { problemResponse } from "../../src/server/http/problem.js";
import { createVercelNodeHandler } from "../../src/server/http/vercel-node.js";

const AddItemSchema = z
  .object({
    variantId: z.string().uuid(),
    quantity: z.number().int().min(1).max(20).default(1),
  })
  .strict();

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
      "X-Content-Type-Options": "nosniff",
      ...extraHeaders,
    },
  });
}

function failure(request: Request, title: string, status: number, code: string): Response {
  return problemResponse({
    title,
    status,
    code,
    instance: new URL(request.url).pathname,
    requestId: request.headers.get("x-vercel-id") ?? crypto.randomUUID(),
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
  const mediaType = (request.headers.get("content-type") ?? "")
    .split(";")[0]
    ?.trim()
    .toLowerCase();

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

async function principalFor(request: Request) {
  try {
    return await resolveVerifiedPrincipal(request);
  } catch (error) {
    if (error instanceof AuthPrincipalUnavailableError) {
      return {
        response: failure(request, "Authentication unavailable", error.status, error.code),
      } as const;
    }

    return {
      response: failure(request, "Authentication unavailable", 503, "AUTH_PROVIDER_UNAVAILABLE"),
    } as const;
  }
}

export async function handleCommerce(request: Request): Promise<Response> {
  const url = new URL(request.url);

  if (request.method === "GET" && url.searchParams.get("view") !== "cart") {
    try {
      const limitRaw = url.searchParams.get("limit") ?? "60";
      if (!/^(?:[1-9]|[1-5][0-9]|60)$/.test(limitRaw)) {
        return failure(request, "Invalid catalogue limit", 400, "VALIDATION_ERROR");
      }

      const data = await withAnonymousTransaction(async (transaction) =>
        transaction
          .select({
            productId: products.id,
            slug: products.slug,
            productName: products.name,
            description: products.description,
            variantId: productVariants.id,
            variantName: productVariants.name,
            sku: productVariants.sku,
            unitPriceMinor: productVariants.priceMinor,
            currency: productVariants.currency,
            inventory: productVariants.inventory,
          })
          .from(productVariants)
          .innerJoin(products, eq(productVariants.productId, products.id))
          .where(and(eq(products.active, true), eq(productVariants.active, true)))
          .orderBy(asc(products.name), asc(productVariants.name))
          .limit(Number(limitRaw)),
      );

      return jsonResponse({ data });
    } catch {
      return failure(request, "Catalogue unavailable", 503, "COMMERCE_SERVICE_UNAVAILABLE");
    }
  }

  if (request.method === "GET" && url.searchParams.get("view") === "cart") {
    const resolved = await principalFor(request);
    if (resolved && "response" in resolved) return resolved.response;

    const principal = resolved;
    if (!principal) {
      return failure(request, "Session required", 401, "AUTHENTICATION_REQUIRED");
    }

    try {
      const data = await withAuthenticatedTransaction(
        { userId: principal.userId },
        async (transaction) =>
          transaction
            .select({
              variantId: productVariants.id,
              productName: products.name,
              productSlug: products.slug,
              variantName: productVariants.name,
              sku: productVariants.sku,
              quantity: cartItems.quantity,
              unitPriceMinor: productVariants.priceMinor,
              currency: productVariants.currency,
              inventory: productVariants.inventory,
            })
            .from(cartItems)
            .innerJoin(productVariants, eq(cartItems.variantId, productVariants.id))
            .innerJoin(products, eq(productVariants.productId, products.id))
            .where(
              and(
                eq(cartItems.userId, principal.userId),
                eq(products.active, true),
                eq(productVariants.active, true),
              ),
            )
            .orderBy(asc(products.name), asc(productVariants.name)),
      );

      const currency = data[0]?.currency ?? "BRL";
      const subtotalMinor = data.reduce(
        (sum, item) => sum + item.unitPriceMinor * item.quantity,
        0,
      );

      return jsonResponse(
        { data, subtotalMinor, currency },
        200,
        principal.sessionCookie ? { "Set-Cookie": principal.sessionCookie } : {},
      );
    } catch {
      return failure(request, "Cart unavailable", 503, "CART_SERVICE_UNAVAILABLE");
    }
  }

  if (request.method !== "POST" && request.method !== "DELETE") {
    return failure(request, "Method not allowed", 405, "METHOD_NOT_ALLOWED");
  }

  if (!sameOrigin(request)) {
    return failure(request, "Cross-origin request rejected", 403, "CSRF_ORIGIN_REJECTED");
  }

  const resolved = await principalFor(request);
  if (resolved && "response" in resolved) return resolved.response;

  const principal = resolved;
  if (!principal) {
    return failure(request, "Session required", 401, "AUTHENTICATION_REQUIRED");
  }

  if (request.method === "POST") {
    const input = AddItemSchema.safeParse(await readJson(request));
    if (!input.success) {
      return failure(request, "Invalid cart item", 400, "VALIDATION_ERROR");
    }

    try {
      const accepted = await withAuthenticatedTransaction(
        { userId: principal.userId },
        async (transaction) => {
          const available = await transaction
            .select({ id: productVariants.id })
            .from(productVariants)
            .innerJoin(products, eq(productVariants.productId, products.id))
            .where(
              and(
                eq(productVariants.id, input.data.variantId),
                eq(productVariants.active, true),
                eq(products.active, true),
              ),
            )
            .limit(1);

          if (!available[0]) return false;

          await transaction
            .insert(carts)
            .values({ userId: principal.userId })
            .onConflictDoNothing();

          await transaction
            .insert(cartItems)
            .values({
              userId: principal.userId,
              variantId: input.data.variantId,
              quantity: input.data.quantity,
            })
            .onConflictDoUpdate({
              target: [cartItems.userId, cartItems.variantId],
              set: {
                quantity: sql.raw(
                  "least(quantity + " + input.data.quantity + ", 20)",
                ),
                updatedAt: new Date(),
              },
            });

          return true;
        },
      );

      if (!accepted) {
        return failure(request, "Product variant unavailable", 404, "VARIANT_NOT_FOUND");
      }

      return jsonResponse(
        { added: true, variantId: input.data.variantId },
        201,
        principal.sessionCookie ? { "Set-Cookie": principal.sessionCookie } : {},
      );
    } catch {
      return failure(request, "Cart update failed", 409, "CART_UPDATE_REJECTED");
    }
  }

  const variantId = z.string().uuid().safeParse(url.searchParams.get("variantId"));
  if (!variantId.success) {
    return failure(request, "Invalid variant id", 400, "VALIDATION_ERROR");
  }

  try {
    const removed = await withAuthenticatedTransaction(
      { userId: principal.userId },
      async (transaction) =>
        transaction
          .delete(cartItems)
          .where(
            and(
              eq(cartItems.userId, principal.userId),
              eq(cartItems.variantId, variantId.data),
            ),
          )
          .returning({ variantId: cartItems.variantId }),
    );

    return jsonResponse(
      { removed: removed.length > 0 },
      200,
      principal.sessionCookie ? { "Set-Cookie": principal.sessionCookie } : {},
    );
  } catch {
    return failure(request, "Cart update failed", 503, "CART_SERVICE_UNAVAILABLE");
  }
}

export default createVercelNodeHandler(handleCommerce);
