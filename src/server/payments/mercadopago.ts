import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

const PreferenceSchema = z.object({
  id: z.string().min(1).max(120),
  init_point: z.string().url(),
  sandbox_init_point: z.string().url().optional(),
});

export interface CheckoutLine {
  variantId: string;
  name: string;
  sku: string;
  quantity: number;
  unitPriceMinor: number;
}

export interface CheckoutOrder {
  orderId: string;
  totalMinor: number;
  currency: string;
  status: string;
  items: CheckoutLine[];
}

export function verifyMercadoPagoSignature(input: {
  signature: string | null;
  requestId: string | null;
  dataId: string | null;
  secret: string;
}): boolean {
  if (!input.signature || !input.requestId || !input.dataId || !input.secret) return false;

  const fields = new Map<string, string>();

  for (const part of input.signature.split(",")) {
    const separator = part.indexOf("=");
    if (separator < 1) continue;

    fields.set(part.slice(0, separator).trim(), part.slice(separator + 1).trim());
  }

  const timestamp = fields.get("ts");
  const suppliedHash = fields.get("v1");

  if (
    !timestamp ||
    !/^[0-9]+$/.test(timestamp) ||
    !suppliedHash ||
    !/^[a-f0-9]{64}$/i.test(suppliedHash)
  ) {
    return false;
  }

  const manifest =
    "id:" + input.dataId + ";request-id:" + input.requestId + ";ts:" + timestamp + ";";
  const expected = createHmac("sha256", input.secret).update(manifest).digest();
  const received = Buffer.from(suppliedHash, "hex");

  return received.length === expected.length && timingSafeEqual(expected, received);
}

export async function createMercadoPagoPreference(input: {
  accessToken: string;
  order: CheckoutOrder;
  publicBaseUrl: string;
}): Promise<{ id: string; checkoutUrl: string }> {
  const baseUrl = new URL(input.publicBaseUrl);

  if (baseUrl.protocol !== "https:") {
    throw new Error("AVANTY public URL must use HTTPS.");
  }

  const response = await fetch("https://api.mercadopago.com/checkout/preferences", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + input.accessToken,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      external_reference: input.order.orderId,
      items: input.order.items.map((item) => ({
        id: item.variantId,
        title: item.name,
        quantity: item.quantity,
        unit_price: item.unitPriceMinor / 100,
        currency_id: input.order.currency,
      })),
      notification_url: new URL("/api/v1/webhooks/mercado-pago", baseUrl).toString(),
      back_urls: {
        success: new URL("/conta/perfil/?checkout=success", baseUrl).toString(),
        failure: new URL("/conta/perfil/?checkout=failure", baseUrl).toString(),
        pending: new URL("/conta/perfil/?checkout=pending", baseUrl).toString(),
      },
      auto_return: "approved",
    }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    throw new Error("Mercado Pago did not create the checkout preference.");
  }

  const payload = PreferenceSchema.parse(await response.json());
  const checkoutUrl = payload.init_point;
  const checkoutHost = new URL(checkoutUrl).hostname;

  if (
    ![
      "www.mercadopago.com.br",
      "sandbox.mercadopago.com.br",
      "www.mercadopago.com",
      "sandbox.mercadopago.com",
    ].includes(checkoutHost)
  ) {
    throw new Error("Mercado Pago returned an unexpected checkout host.");
  }

  return { id: payload.id, checkoutUrl };
}
