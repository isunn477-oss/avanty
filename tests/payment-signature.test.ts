import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyMercadoPagoSignature } from "../src/server/payments/mercadopago.js";

describe("Mercado Pago webhook signature", () => {
  const secret = "test-webhook-secret-that-is-not-a-production-key";
  const dataId = "123456789";
  const requestId = "4ed4fa2b-0b31-42ec-a62f-ad793c486c59";
  const timestamp = "1781009491";
  const manifest = "id:" + dataId + ";request-id:" + requestId + ";ts:" + timestamp + ";";
  const signature = createHmac("sha256", secret).update(manifest).digest("hex");

  it("validates the documented HMAC-SHA256 manifest", () => {
    expect(
      verifyMercadoPagoSignature({
        signature: "ts=" + timestamp + ",v1=" + signature,
        requestId,
        dataId,
        secret,
      }),
    ).toBe(true);
  });

  it("rejects altered payload identifiers and forged digests", () => {
    expect(
      verifyMercadoPagoSignature({
        signature: "ts=" + timestamp + ",v1=" + signature,
        requestId,
        dataId: "123456788",
        secret,
      }),
    ).toBe(false);

    expect(
      verifyMercadoPagoSignature({
        signature: "ts=" + timestamp + ",v1=" + "0".repeat(64),
        requestId,
        dataId,
        secret,
      }),
    ).toBe(false);
  });

  it("rejects missing fields and malformed signatures", () => {
    expect(
      verifyMercadoPagoSignature({
        signature: null,
        requestId,
        dataId,
        secret,
      }),
    ).toBe(false);

    expect(
      verifyMercadoPagoSignature({
        signature: "ts=abc,v1=not-a-digest",
        requestId,
        dataId,
        secret,
      }),
    ).toBe(false);
  });
});
