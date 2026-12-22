import { Readable } from "node:stream";
import type { IncomingMessage, ServerResponse } from "node:http";
import { describe, expect, it } from "vitest";
import { createVercelNodeHandler } from "../src/server/http/vercel-node.js";

interface MockResponse {
  statusCode: number;
  headers: Map<string, string | string[]>;
  body: Buffer | undefined;
  setHeader(name: string, value: string | number | readonly string[]): this;
  end(chunk?: string | Uint8Array): this;
}

function createRequest(
  options: {
    url?: string;
    method?: string;
    headers?: Record<string, string>;
    body?: unknown;
  } = {},
): IncomingMessage {
  const stream = Readable.from([]) as IncomingMessage;
  Object.assign(stream, {
    url: options.url ?? "/api/test",
    method: options.method ?? "POST",
    headers: {
      host: "avanty.test",
      origin: "https://avanty.test",
      "x-forwarded-proto": "https",
      ...(options.body !== undefined ? { "content-type": "application/json" } : {}),
      ...options.headers,
    },
    body: options.body,
    socket: { encrypted: true },
  });
  return stream;
}

function createResponse(): { response: ServerResponse; captured: MockResponse } {
  const captured: MockResponse = {
    statusCode: 0,
    headers: new Map(),
    body: undefined,
    setHeader(name, value) {
      this.headers.set(name.toLowerCase(), value as string | string[]);
      return this;
    },
    end(chunk) {
      if (chunk !== undefined) {
        this.body = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      } else {
        this.body = Buffer.alloc(0);
      }
      return this;
    },
  };

  return {
    response: captured as unknown as ServerResponse,
    captured,
  };
}

describe("Vercel Node function adapter", () => {
  it("converts parsed JSON requests and writes web responses", async () => {
    const request = createRequest({ body: { hello: "AVANTY" } });
    const { response, captured } = createResponse();
    const handler = createVercelNodeHandler(async (webRequest) => {
      const body = (await webRequest.json()) as { hello: string };
      return Response.json(
        { received: body.hello, origin: new URL(webRequest.url).origin },
        { status: 201 },
      );
    });

    await handler(request, response);

    expect(captured.statusCode).toBe(201);
    expect(captured.headers.get("content-type")).toContain("application/json");
    expect(JSON.parse(captured.body?.toString("utf8") ?? "{}")).toEqual({
      received: "AVANTY",
      origin: "https://avanty.test",
    });
  });

  it("preserves multiple Set-Cookie headers as separate cookies", async () => {
    const request = createRequest({ method: "GET" });
    const { response, captured } = createResponse();
    const handler = createVercelNodeHandler(() => {
      const result = new Response(null, { status: 204 });
      result.headers.append("Set-Cookie", "a=1; HttpOnly; Path=/");
      result.headers.append("Set-Cookie", "b=2; HttpOnly; Path=/");
      return result;
    });

    await handler(request, response);

    const cookies = captured.headers.get("set-cookie");
    expect(Array.isArray(cookies)).toBe(true);
    expect(cookies).toHaveLength(2);
  });

  it("does not allow a scheme-relative request target to replace the host", async () => {
    const request = createRequest({ url: "//attacker.example/fake", method: "GET" });
    const { response, captured } = createResponse();
    const handler = createVercelNodeHandler((webRequest) =>
      Response.json({ origin: new URL(webRequest.url).origin }),
    );

    await handler(request, response);

    const body = JSON.parse(captured.body?.toString("utf8") ?? "{}") as { origin: string };
    expect(body.origin).toBe("https://avanty.test");
  });

  it("converts unexpected handler errors to a generic non-cacheable 500", async () => {
    const request = createRequest({ method: "GET" });
    const { response, captured } = createResponse();
    const handler = createVercelNodeHandler(() => {
      throw new Error("private database credential must not leak");
    });

    await handler(request, response);

    expect(captured.statusCode).toBe(500);
    expect(captured.headers.get("cache-control")).toBe("no-store");
    expect(captured.body?.toString("utf8")).not.toContain("private database credential");
    expect(captured.body?.toString("utf8")).toContain("INTERNAL_SERVER_ERROR");
  });
});
