import { desc, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { withAuthenticatedTransaction } from "../../../db/client.js";
import { orderItems, orders } from "../../../db/schema/commerce.js";
import { profiles } from "../../../db/schema/identity.js";
import {
  AuthPrincipalUnavailableError,
  resolveVerifiedPrincipal,
} from "../../../src/server/auth/principal.js";
import { problemResponse } from "../../../src/server/http/problem.js";
import { createVercelNodeHandler } from "../../../src/server/http/vercel-node.js";

function failure(request: Request, title: string, status: number, code: string): Response {
  return problemResponse({
    title,
    status,
    code,
    instance: new URL(request.url).pathname,
    requestId: request.headers.get("x-vercel-id") ?? crypto.randomUUID(),
  });
}

export async function handleAdminOrders(request: Request): Promise<Response> {
  if (request.method !== "GET") {
    return failure(request, "Method not allowed", 405, "METHOD_NOT_ALLOWED");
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

  if (!principal) {
    return failure(request, "Session required", 401, "AUTHENTICATION_REQUIRED");
  }

  const rawLimit = new URL(request.url).searchParams.get("limit") ?? "50";
  const parsedLimit = z.string().regex(/^(?:[1-9]|[1-9][0-9]|100)$/).safeParse(rawLimit);

  if (!parsedLimit.success) {
    return failure(request, "Invalid limit", 400, "VALIDATION_ERROR");
  }

  try {
    const result = await withAuthenticatedTransaction(
      { userId: principal.userId },
      async (transaction) => {
        const [permission] = await transaction
          .select({
            allowed: sql.raw("public.has_permission('orders.read')").mapWith(Boolean),
          })
          .from(profiles)
          .limit(1);

        if (!permission?.allowed) return null;

        const data = await transaction
          .select()
          .from(orders)
          .orderBy(desc(orders.createdAt))
          .limit(Number(parsedLimit.data));
        const ids = data.map((order) => order.id);
        const items = ids.length
          ? await transaction.select().from(orderItems).where(inArray(orderItems.orderId, ids))
          : [];

        return {
          data: data.map((order) => ({
            ...order,
            items: items.filter((item) => item.orderId === order.id),
          })),
        };
      },
    );

    if (result === null) {
      return failure(request, "Order management permission required", 403, "FORBIDDEN");
    }

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
        ...(principal.sessionCookie ? { "Set-Cookie": principal.sessionCookie } : {}),
      },
    });
  } catch {
    return failure(request, "Order service unavailable", 503, "ORDER_SERVICE_UNAVAILABLE");
  }
}

export default createVercelNodeHandler(handleAdminOrders);
