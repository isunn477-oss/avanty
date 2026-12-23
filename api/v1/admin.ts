import { handleAdminAudit } from "../../src/server/admin/audit.js";
import { handleAdminOrders } from "../../src/server/admin/orders.js";
import { problemResponse } from "../../src/server/http/problem.js";
import { createVercelNodeHandler } from "../../src/server/http/vercel-node.js";

const ADMIN_ROUTE_QUERY = "__avanty_admin_route";

const adminRoutes = {
  audit: {
    path: "/api/v1/admin/audit",
    handler: handleAdminAudit,
  },
  orders: {
    path: "/api/v1/admin/orders",
    handler: handleAdminOrders,
  },
} as const;

export const ADMIN_ROUTE_PATHS = Object.values(adminRoutes).map((route) => route.path);

export async function handleAdminRouter(request: Request): Promise<Response> {
  const forwardedUrl = new URL(request.url);
  const routeKey = forwardedUrl.searchParams.get(ADMIN_ROUTE_QUERY);
  const route = routeKey && routeKey in adminRoutes
    ? adminRoutes[routeKey as keyof typeof adminRoutes]
    : undefined;

  if (!route) {
    return problemResponse({
      title: "Administration route not found",
      status: 404,
      code: "ADMIN_ROUTE_NOT_FOUND",
      instance: forwardedUrl.pathname,
      requestId: request.headers.get("x-vercel-id") ?? crypto.randomUUID(),
    });
  }

  forwardedUrl.pathname = route.path;
  forwardedUrl.searchParams.delete(ADMIN_ROUTE_QUERY);

  return route.handler(new Request(forwardedUrl, request));
}

export default createVercelNodeHandler(handleAdminRouter);
