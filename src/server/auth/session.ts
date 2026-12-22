import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { z } from "zod";

const COOKIE_BASE_NAME = "avanty_session";
const COOKIE_HOST_NAME = "__Host-avanty_session";
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

const SessionSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  expiresAt: z.number().int().positive(),
});

export type AuthSession = z.infer<typeof SessionSchema>;

export class SessionConfigurationError extends Error {
  constructor() {
    super("The authentication cookie encryption secret is not configured.");
    this.name = "SessionConfigurationError";
  }
}

function getCookieSecret(secret = process.env.AVANTY_AUTH_COOKIE_SECRET): string {
  if (!secret || Buffer.byteLength(secret, "utf8") < 32) {
    throw new SessionConfigurationError();
  }
  return secret;
}

function getEncryptionKey(secret: string): Buffer {
  return createHash("sha256").update(secret, "utf8").digest();
}

function cookieName(): string {
  return process.env.NODE_ENV === "production" ? COOKIE_HOST_NAME : COOKIE_BASE_NAME;
}

export function sealSession(
  session: AuthSession,
  secret = process.env.AVANTY_AUTH_COOKIE_SECRET,
): string {
  const validated = SessionSchema.parse(session);
  const key = getEncryptionKey(getCookieSecret(secret));
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(validaֻǱ˞