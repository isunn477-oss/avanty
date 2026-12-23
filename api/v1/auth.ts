import {
  handleLogin,
  handleLogout,
  handleMfaEnroll,
  handleMfaEnrollVerify,
  handleMfaFactors,
  handleMfaRemove,
  handleMfaVerify,
  handleOAuthCallback,
  handleOAuthStart,
  handlePasswordUpdate,
  handleRecovery,
  handleSession,
  handleSignup,
  handleVerify,
} from "../../src/server/auth/handlers.js";
import { problemResponse } from "../../src/server/http/problem.js";
import { createVercelNodeHandler } from "../../src/server/http/vercel-node.js";

type AuthHandler = (request: Request) => Promise<Response>;

const AUTH_BASE_PATH = "/api/v1/auth";
const AUTH_ROUTE_QUERY = "__avanty_auth_route";

const authRoutes = {
  "/api/v1/auth/login": handleLogin,
  "/api/v1/auth/logout": handleLogout,
  "/api/v1/auth/mfa/enroll-verify": handleMfaEnrollVerify,
  "/api/v1/auth/mfa/enroll": handleMfaEnroll,
  "/api/v1/auth/mfa/factors": handleMfaFactors,
  "/api/v1/auth/mfa/remove": handleMfaRemove,
  "/api/v1/auth/mfa/verify": handleMfaVerify,
  "/api/v1/auth/oauth/callback": handleOAuthCallback,
  "/api/v1/auth/oauth/start": handleOAuthStart,
  "/api/v1/auth/password": handlePasswordUpdate,
  "/api/v1/auth/recover": handleRecovery,
  "/api/v1/auth/session": handleSession,
  "/api/v1/auth/signup": handleSignup,
  "/api/v1/auth/verify": handleVerify,
} satisfies Record<string, AuthHandler>;

export const AUTH_ROUTE_PATHS = Object.keys(authRoutes);

export async function handleAuthRouter(request: Request): Promise<Response> {
  const forwardedUrl = new URL(request.url);
  const routedPath = forwardedUrl.searchParams.get(AUTH_ROUTE_QUERY);
  const routePath =
    routedPath === null
      ? forwardedUrl.pathname
      : `${AUTH_BASE_PATH}/${routedPath.replace(/^\/+/, "")}`;

  const handler = (authRoutes as Record<string, AuthHandler>)[routePath];
  if (!handler) {
    return problemResponse({
      title: "Authentication route not found",
      status: 404,
      code: "AUTH_ROUTE_NOT_FOUND",
      instance: routePath,
    });
  }

  forwardedUrl.pathname = routePath;
  forwardedUrl.searchParams.delete(AUTH_ROUTE_QUERY);

  return handler(new Request(forwardedUrl, request));
}

export default createVercelNodeHandler(handleAuthRouter);
