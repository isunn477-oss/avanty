import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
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
    cipher.update(JSON.stringify(validated), "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();

  return [
    "v1",
    iv.toString("base64url"),
    tag.toString("base64url"),
    encrypted.toString("base64url"),
  ].join(".");
}

export function openSession(
  token: string,
  secret = process.env.AVANTY_AUTH_COOKIE_SECRET,
): AuthSession | null {
  const resolvedSecret = getCookieSecret(secret);
  try {
    const parts = token.split(".");
    if (parts.length !== 4 || parts[0] !== "v1") return null;

    const [, ivPart, tagPart, encryptedPart] = parts;
    if (!ivPart || !tagPart || !encryptedPart) return null;

    const key = getEncryptionKey(resolvedSecret);
    const decipher = createDecipheriv(
      "aes-256-gcm",
      key,
      Buffer.from(ivPart, "base64url"),
    );
    decipher.setAuthTag(Buffer.from(tagPart, "base64url"));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encryptedPart, "base64url")),
      decipher.final(),
    ]).toString("utf8");

    return SessionSchema.parse(JSON.parse(decrypted));
  } catch {
    return null;
  }
}

function readCookieHeader(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;

  for (const item of cookieHeader.split(";")) {
    const separator = item.indexOf("=");
    if (separator < 0) continue;
    if (item.slice(0, separator).trim() !== name) continue;

    try {
      return decodeURIComponent(item.slice(separator + 1).trim());
    } catch {
      return null;
    }
  }

  return null;
}

export function readSessionCookie(request: Request): AuthSession | null {
  const token = readCookieHeader(request.headers.get("cookie"), cookieName());
  if (!token) return null;
  return openSession(token);
}

function cookieAttributes(maxAge: number): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

export function createSessionCookie(session: AuthSession): string {
  const token = encodeURIComponent(sealSession(session));
  return `${cookieName()}=${token}; ${cookieAttributes(COOKIE_MAX_AGE_SECONDS)}`;
}

export function clearSessionCookie(): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${cookieName()}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT${secure}`;
}
