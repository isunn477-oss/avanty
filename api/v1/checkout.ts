import { z } from "zod";
import {
  AuthPrincipalUnavailableError,
  resolveVerifiedPrincipal,
} from "../../src/server/auth/principal.js";
import {
  getSupabaseConfig,
  supabaseRpcRequest,
  supabaseServiceRpcRequest,
} from "../../src/server/auth/supabase.js";
import { createMercadoPagoPreference } from "../../src/server/payments/mercadopago.js";
import { problemResponse } from "../../src/server/http/problem.js";
import { createVercelNodeHandler } from "../../src/server/http/vercel-node.js";

const CheckoutOrderSchema = z.object({
  orderId: z.string().uuid(),
  totalMinor: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  currency: z.string().regex(/^[A-Z]{3}$/),
  status: z.string(),
  preferenceId: z.string().nullable().optional(),
  checkoutUrl: z.string().url().nullable().optional(),
  items: z.array(
    z.object({
      variantId: z.string().uuid(),
      name: z.string().min(1),
      sku: z.string().min(1),
      quantity: z.number().int().positive(),
      unitPriceMinor: z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER),
    }),
  ),
});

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

export async function handleCheckout(request: Request): Promise<Response> {
  if (request.method !== "POST") {
    return failure(request, "Method not allowed", 405, "METHOD_NOT_ALLOWED");
  }

  if (!sameOrigin(request)) {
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

  if (!principal) {
    return failure(request, "Session required", 401, "AUTHENTICATION_REQUIRED");
  }

  const idempotencyKey = request.headers.get("idempotency-key") ?? "";
  if (!/^[A-Za-z0-9._:-]{8,128}$/.test(idempotencyKey)) {
    return failure(request, "A valid Idempotency-Key header is required", 400, "IDEMPOTENCY_KEY_REQUIRED");
  }

  const accessToken = process.env.MERCADO_PAGO_ACCESS_TOKEN;
  const publicBaseUrl = process.env.AVANTY_PUBLIC_BASE_URL;

  if (
    !accessToken ||
    !process.env.MERCADO_PAGO_WEBHOOK_SECRET ||
    !process.env.AVANTY_SUPABASE_SERVICE_ROLE_KEY ||
    !publicBaseUrl
  ) {
    return failure(request, "Checkout provider is not configured", 503, "CHECKOUT_NOT_CONFIGURED");
  }

  try {
    const config = getSupabaseConfig();
    const rawOrder = await supabaseRpcRequest<unknown>(
      config,
      "avanty_create_checkout_order",
      { p_idempotency_key: idempotencyKey },
      principal.session.accessToken,
    );
    const order = CheckoutOrderSchema.parse(rawOrder);

    if (order.status !== "pending_payment") {
      return failure(request, "Order is no longer awaiting payment", 409, "ORDER_NOT_PAYABLE");
    }

    if (order.checkoutUrl && order.preferenceId) {
      return new Response(
        JSON.stringify({
          orderId: order.orderId,
          amountMinor: order.totalMinor,
          currency: order.currency,
          checkoutUrl: order.checkoutUrl,
          status: order.status,
        }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store, max-age=0",
            "X-Content-Type-Options": "nosniff",
            ...(principal.sessionCookie ? { "Set-Cookie": principal.sessionCookie } : {}),
          },
        },
      );
    }

    const preference = await createMercadoPagoPreference({
      accessToken,
      order,
      publicBaseUrl,
    });

    await supabaseServiceRpcRequest<boolean>("avanty_attach_checkout_preference", {
      p_order_id: order.orderId,
      p_preference_id: preference.id,
      p_checkout_url: preference.checkoutUrl,
    });

    return new Response(
      JSON.stringify({
        orderId: order.orderId,
        amountMinor: order.totalMinor,
        currency: order.currency,
        checkoutUrl: preference.checkoutUrl,
        status: "pending_payment",
      }),
      {
        status: 201,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store, max-age=0",
          "X-Content-Type-Options": "nosniff",
          ...(principal.sessionCookie ? { "Set-Cookie": principal.sessionCookie } : {}),
        },
      },
    );
  } catch {
    return failure(request, "Checkout could not be completed", 503, "CHECKOUT_SERVICE_UNAVAILABLE");
  }
}

export default createVercelNodeHandler(handleCheckout);
