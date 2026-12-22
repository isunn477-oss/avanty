import { env } from "node:process";
import { inspectEnvironment } from "../../src/server/config/env.js";
import { problemResponse } from "../../src/server/http/problem.js";
import { createVercelNodeHandler } from "../../src/server/http/vercel-node.js";

export async function handleHealth(request: Request): Promise<Response> {
    const requestId = request.headers.get("x-vercel-id") ?? crypto.randomUUID();

    if (request.method !== "GET" && request.method !== "HEAD") {
      return problemResponse({
        title: "Method not allowed",
        status: 405,
        detail: "This endpoint accepts GET and HEAD requests only.",
        instance: new URL(request.url).pathname,
        code: "METHOD_NOT_ALLOWED",
        requestId,
      });
    }

    const environment = inspectEnvironment(env);
    const body = {
      service: "avanty-api",
      apiVersion: "v1",
      status: "ok",
      readiness: environment.valid && environment.capabilities.database ? "ready" : "limited",
      capabilities: environment.capabilities,
      configurationValid: environment.valid,
      configurationIssues: environment.issues.map(({ key, code }) => ({ key, code })),
      timestamp: new Date().toISOString(),
      requestId,
    };

    return new Response(request.method === "HEAD" ? null : JSON.stringify(body), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
        "X-Request-Id": requestId,
      },
    });
}

export default createVercelNodeHandler(handleHealth);
