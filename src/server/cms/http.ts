import { problemResponse } from "../http/problem.js";

export function cmsJson(
  body: unknown,
  status = 200,
  headers: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
      Vary: "Cookie",
      ...headers,
    },
  });
}

export function cmsProblem(
  request: Request,
  title: string,
  status: number,
  code: string,
  detail?: string,
): Response {
  return problemResponse({
    title,
    status,
    code,
    ...(detail ? { detail } : {}),
    instance: new URL(request.url).pathname,
    requestId: request.headers.get("x-vercel-id") ?? crypto.randomUUID(),
  });
}

export async function readCmsJson(request: Request): Promise<unknown | null> {
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.split(";")[0]?.trim().toLowerCase() !== "application/json") return null;

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > 1_048_576) return null;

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
      if (total > 1_048_576) {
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

export function sameOriginPost(request: Request): boolean {
  if (request.method !== "POST" && request.method !== "PATCH" && request.method !== "DELETE") {
    return true;
  }
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export function cmsMethodNotAllowed(request: Request, methods: string[]): Response {
  return new Response(
    JSON.stringify({
      type: "about:blank",
      title: "Method not allowed",
      status: 405,
      code: "METHOD_NOT_ALLOWED",
    }),
    {
      status: 405,
      headers: {
        "Content-Type": "application/problem+json; charset=utf-8",
        Allow: methods.join(", "),
        "Cache-Control": "no-store",
      },
    },
  );
}
