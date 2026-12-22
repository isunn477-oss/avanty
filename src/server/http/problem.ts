export interface ProblemDetails {
  type?: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  code?: string;
  requestId?: string;
}

export function problemResponse(problem: ProblemDetails): Response {
  const status = Math.min(599, Math.max(400, Math.trunc(problem.status)));
  const body = {
    type: problem.type ?? "about:blank",
    title: problem.title,
    status,
    ...(problem.detail ? { detail: problem.detail } : {}),
    ...(problem.instance ? { instance: problem.instance } : {}),
    ...(problem.code ? { code: problem.code } : {}),
    ...(problem.requestId ? { requestId: problem.requestId } : {}),
  };

  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/problem+json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
