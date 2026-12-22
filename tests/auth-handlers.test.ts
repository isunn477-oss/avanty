import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  handleLogin,
  handleLogout,
  handlePasswordUpdate,
  handleRecovery,
  handleSession,
  handleVerify,
} from "../src/server/auth/handlers.js";
import { createSessionCookie } from "../src/server/auth/session.js";

const USER_ID = "00000000-0000-4000-8000-000000000099";
const ACCESS_TOKEN = "access-token-must-remain-on-server";
const REFRESH_TOKEN = "refresh-token-must-remain-on-server";
const COOKIE_SECRET = "test-auth-cookie-secret-with-strong-random-length";
const originalEnv = {
  nodeEnv: process.env.NODE_ENV,
  url: process.env.AVANTY_SUPABASE_URL,
  anonKey: process.env.AVANTY_SUPABASE_ANON_KEY,
  cookieSecret: process.env.AVANTY_AUTH_COOKIE_SECRET,
};

const providerSession = {
  access_token: ACCESS_TOKEN,
  refresh_token: REFRESH_TOKEN,
  expires_in: 3_600,
};

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function authenticatedRequest(path: string, body?: unknown, cookie?: string): Request {
  return new Request("https://avanty.test" + path, {
    method: "POST",
    headers: {
      origin: "https://avanty.test",
      ...(body !== undefined ? { "content-type": "application/json" } : {}),
      ...(cookie ? { cookie: cookie.split(";")[0] ?? "" } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
}

functiֻǱ˞