import { z } from "zod";
import { createSessionCookie, readSessionCookie, type AuthSession } from "./session.js";
import {
  getSupabaseConfig,
  SupabaseRequestError,
  supabaseAuthRequest,
  type SupabaseConfig,
} from "./supabase.js";

const UserSchema = z.object({ id: z.string().uuid() });
const SessionSchema = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1),
  expires_in: z.number().positive(),
});
const REFRESH_SKEW_MS = 30_000;

export class AuthPrincipalUnavailableError extends Error {
  constructor(
    readonly status: 401 | 503,
    readonly code: string,
  ) {
    super(
      status === 401
        ? "A valid AVANTY account session is required."
        : "Identity provider is unavailable.",
    );
    this.name = "AuthPrincipalUnavailableError";
  }
}

export interface VerifiedPrincipal {
  userId: string;
  session: AuthSession;
  sessionCookie?: string;
}

function sessionFromProvider(payload: unknown): AuthSession {
  const session = SessionSchema.parse(payload);
  return {
    accessToken: session.access_token,
    refreshToken: session.refresh_token,
    expiresAt: Date.now() + session.expires_in * 1_000,
  };
}

async function refresh(config: SupabaseConfig, session: AuthSession): Promise<AuthSession> {
  return sessionFromProvider(
    await supabaseAuthRequest<unknown>(config, "token?grant_type=refresh_token", {
      body: { refresh_token: session.refreshToken },
    }),
  );
}

async function verifiedUserId(config: SupabaseConfig, accessToken: string): Promise<string> {
  const payload = await supabaseAuthRequest<unknown>(config, "user", {
    method: "GET",
    accessToken,
  });
  return UserSchema.parse(payload).id;
}

export async function resolveVerifiedPrincipal(
  request: Request,
): Promise<VerifiedPrincipal | null> {
  const cookieSession = readSessionCookie(request);
  if (!cookieSession) return null;

  let config: SupabaseConfig;
  try {
    config = getSupabaseConfig();
  } catch {
    throw new AuthPrincipalUnavailableError(503, "AUTH_NOT_CONFIGURED");
  }

  let activeSession = cookieSession;
  try {
    if (activeSession.expiresAt <= Date.now() + REFRESH_SKEW_MS) {
      activeSession = await refresh(config, activeSession);
    }

    let userId: string;
    try {
      userId = await verifiedUserId(config, activeSession.accessToken);
    } catch (error) {
      if (!(error instanceof SupabaseRequestError) || error.status !== 401) {
        throw error;
      }
      activeSession = await refresh(config, activeSession);
      userId = await verifiedUserId(config, activeSession.accessToken);
    }

    return {
      userId,
      session: activeSession,
      ...(activeSession !== cookieSession
        ? { sessionCookie: createSessionCookie(activeSession) }
        : {}),
    };
  } catch (error) {
    if (error instanceof SupabaseRequestError && [400, 401].includes(error.status)) {
      throw new AuthPrincipalUnavailableError(401, "SESSION_EXPIRED");
    }
    throw new AuthPrincipalUnavailableError(503, "AUTH_PROVIDER_UNAVAILABLE");
  }
}
