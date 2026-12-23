import { z } from "zod";
import { supabaseServiceRpcRequest } from "../../../src/server/auth/supabase.js";
import { problemResponse } from "../../../src/server/http/problem.js";
import { createVercelNodeHandler } from "../../../src/server/http/vercel-node.js";
import { verifyMercadoPagoSignature } from "../../../src/server/payments/mercadopago.js";

const PaymentSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  status: z.string().min(1).max(40),
  external_reference: z.string().uuid(),
  transaction_amount: z.number().finite().nonnegative(),
  currency_id: z.string().regex(/^[A-Z]{3}$/),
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

export async function handleMercadoPagoWebhook(request: Request): Promise<Response> {
  if (request.method !== "POST") {
    return failure(request, "Method not allowed", 405, "METHOD_NOT_ALLOWED");
  }

  const url = new URL(request.url);
  const notificationType = url.searchParams.get("type");

  if (notificationType && notificationType !== "payment") {
    return new Response(null, {
      status: 204,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const dataId = url.searchParams.get("data.id");
  const accessToken = process.env.MERCADO_PAGO_ACCESS_TOKEN;
  const webhookSecret = process.env.MERCADO_PAGO_WEBHOOK_SECRET;

  if (
    !accessToken ||
    !webhookSecret ||
    !process.env.AVANTY_SUPABASE_SERVICE_ROLE_KEY
  ) {
    return failure(request, "Payment webhook is not configured", 503, "PAYMENT_WEBHOOK_NOT_CONFIGURED");
  }

  const validSignature = verifyMercadoPagoSignature({
    signature: request.headers.get("x-signature"),
    requestId: request.headers.get("x-request-id"),
    dataId,
    secret: webhookSecret,
  });

  if (!validSignature) {
    return failure(request, "Invalid webhook signature", 401, "WEBHOOK_SIGNATURE_INVALID");
  }

  if (!dataId || !/^[0-9]+$/.test(dataId)) {
    return failure(request, "Invalid payment identifier", 400, "PAYMENT_ID_INVALID");
  }

  try {
    const providerResponse = await fetch(
      "https://api.mercadopago.com/v1/payments/" + encodeURIComponent(dataId),
      {
        method: "GET",
        headers: {
          Authorization: "Bearer " + accessToken,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(10_000),
      },
    );

    if (!providerResponse.ok) {
      return failure(request, "Payment provider could not verify the payment", 503, "PAYMENT_LOOKUP_FAILED");
    }

    const payment = PaymentSchema.parse(await providerResponse.json());

    if (payment.id !== dataId) {
      return failure(request, "Payment identifier mismatch", 400, "PAYMENT_ID_MISMATCH");
    }

    const amountMinor = Math.round(payment.transaction_amount * 100);
    if (!Number.isSafeInteger(amountMinor)) {
      return failure(request, "Invalid payment amount", 400, "PAYMENT_AMOUNT_INVALID");
    }

    const result = await supabaseServiceRpcRequest<string>(
      "avanty_record_mercado_pago_event",
      {
        p_event_key: "mp:" + payment.id + ":" + payment.status,
        p_payment_id: payment.id,
        p_order_id: payment.external_reference,
        p_payment_status: payment.status,
        p_amount_minor: amountMinor,
        p_currency: payment.currency_id,
        p_payload: {
          id: payment.id,
          status: payment.status,
          external_reference: payment.external_reference,
          transaction_amount: payment.transaction_amount,
          currency_id: payment.currency_id,
        },
      },
    );

    return new Response(JSON.stringify({ received: true, result }), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return failure(request, "Payment event could not be processed", 503, "PAYMENT_EVENT_PROCESSING_FAILED");
  }
}

export default createVercelNodeHandler(handleMercadoPagoWebhook);
