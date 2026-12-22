import type { IncomingHttpHeaders, IncomingMessage, ServerResponse } from "node:http";
import { problemResponse } from "./problem.js";

type VercelRequest = IncomingMessage & { body?: unknown };
type WebHandler = (request: Request) => Promise<Response> | Response;

function headerValue(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value.join(", ");
  return value;
}

function requestHeaders(source: IncomingHttpHeaders): Headers {
  const headers = new Headers();
  const hopByHop = new Set([
    "host",
    "connection",
    "keep-alive",
    "proxy-authenticate",
    "proxy-authorization",
    "te",
    "trailer",
    "transfer-encoding",
    "upgrade",
    "content-length",
  ]);

  for (const [key, value] of Object.entries(source)) {
    if (hopByHop.has(key.toLowerCase())) continue;
    const normalized = headerValue(value);
    if (normalized !== undefined) headers.set(key, normalized);
  }

  return headers;
}

function serializeParsedBody(body: unknown): string | undefined {
  if (body === undefined) return undefined;
  if (typeof body === "string") return body;
  if (body instanceof Uint8Array) return Buffer.from(body).toString("utf8");
  if (body instanceof ArrayBuffer) return Buffer.from(body).toString("utf8");
  return JSON.stringify(body);
}

function requestUrl(request: IncomingMessage): URL {
  const rawUrl = request.url ?? "/";
  let strippedPath = rawUrl;
  while (strippedPath.startsWith("/")) strippedPath = strippedPath.slice(1);
  const safePath =
    rawUrl.startsWith("/") && !rawUrl.startsWith("//") ? rawUrl : `/${strippedPath}`;
  const host = headerValue(request.headers.host) ?? "localhost";
  const forwardedProto = headerValue(request.headers["x-forwarded-proto"])
    ?.split(",")[0]
    ?.trim();
  const protocol =
    forwardedProto === "http" || forwardedProto === "https"
      ? forwardedProto
      : Boolean((request.socket as typeof request.socket & { encrypted?: boolean }).encrypted)
        ? "https"
        : "http";
  return new URL(safePath, `${protocol}://${host}`);
}

async function toWebRequest(request: VercelRequest): Promise<Request> {
  const url = requestUrl(request);
  const method = (request.method ?? "GET").toUpperCase();
  const headers = requestHeaders(request.headers);
  let body = serializeParsedBody(request.body);

  if (
    body === undefined &&
    method !== "GET" &&
    method !== "HEAD" &&
    request.readable
  ) {
    const chunks: Buffer[] = [];
    for await (const chunk of request) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
    }
    if (chunks.length > 0) body = Buffer.concat(chunks).toString("utf8");
  }

  if (body !== undefined && !headers.has("content-type")) {
    headers.set("Content-Type", "application/json");
  }

  return new Request(url, {
    method,
    headers,
    ...(body !== undefined && method !== "GET" && method !== "HEAD" ? { body } : {}),
  });
}

function applyWebResponse(response: Response, target: ServerResponse): void {
  target.statusCode = response.status;

  const headers = response.headers as Headers & { getSetCookie?: () => string[] };
  const cookies = headers.getSetCookie?.() ?? [];
  for (const [key, value] of headers.entries()) {
    if (key.toLowerCase() === "set-cookie") continue;
    target.setHeader(key, value);
  }
  if (cookies.length > 0) {
    target.setHeader("Set-Cookie", cookies);
  } else {
    const cookie = headers.get("set-cookie");
    if (cookie) target.setHeader("Set-Cookie", cookie);
  }
}

export function createVercelNodeHandler(handler: WebHandler) {
  return async (request: VercelRequest, response: ServerResponse): Promise<void> => {
    try {
      const webRequest = await toWebRequest(request);
      const webResponse = await handler(webRequest);
      applyWebResponse(webResponse, response);
      const payload = Buffer.from(await webResponse.arrayBuffer());
      response.end(payload);
    } catch {
      const failure = problemResponse({
        title: "Internal server error",
        status: 500,
        code: "INTERNAL_SERVER_ERROR",
      });
      applyWebResponse(failure, response);
      response.end(Buffer.from(await failure.arrayBuffer()));
    }
  };
}
