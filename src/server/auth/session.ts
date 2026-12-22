import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from "node:crypto";
import { z } from "zod";

const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
const OAUTH_COOKIE_TTL_SECONDS = 5 * 60;
const MFA_PENDING_TTL_SECONDS = 5 * 60;

const COOKIE_NAMES = {
  session: { local: "avanty_session", production: "__Host-avanty_session" },
  oauth: { local: "avanty_oauth", production: "__Host-avanty_oauth" },
  mfaPending: { local: "avanty_mfa_pending", production: "__Host-avanty_mfa_pending" },
} as const;

const SessionSchema = z.object({
  accessToken: z.string().min(1),
  refreshToken: z.string().min(1),
  expiresAt: z.number().int().positive(),
});

const OAuthAttemptSchema = z.object({
  state: z.string().min(32).max(128),
  verifier: z.string().min(43).max(128),
  expiresAt: z.number().int().positive(),
});

const PendingFactorSchema = z.object({
  id: z.string().uuid(),
  friendlyName: z.string().max(80).nullable(),
});

const PendingMfaSchema = z.object({
  session: SessionSchema,
  factors: z.array(PendingFactorSchema).min(1).max(8),
  purpose: z.enum(["login", "recovery"]).default("login"),
  expiresAt: z.number().int().positive(),
});

export type AuthSession = z.infer<typeof SessionSchema>;
export type OAuthAttempt = z.infer<typeof OAuthAttemptSchema>;
export type PendingMfa = z.infer<typeof PendingMfaSchema>;
export type PendingFactor = z.infer<typeof PendingFactorSchema>;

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

function sealPayload(payload: unknown, secret?: string): string {
  const key = getEncryptionKey(getCookieSecret(secret));
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(payload), "utf8"),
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

function openPayload<T>(
  token: string,
  schema: z.ZodType<T>,
  secret?: string,
): T | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 4 || parts[0] !== "v1") return null;

    const [, ivPart, tagPart, encryptedPart] = parts;
    if (!ivPart || !tagPart || !encryptedPart) return null;

    const key = getEncryptionKey(getCookieSecret(secret));
    const decipher = createDecipheriv("aes-256-gcm", key, Buffer.from(ivPart, "base64url"));
    decipher.setAuthTag(Buffer.from(tagPart, "base64url"));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(encryptedPart, "base64url")),
      decipher.final(),
    ]).toString("utf8");

    return schema.parse(JSON.parse(decrypted));
  } catch {
    return null;
  }
}

function cookieName(kind: keyof typeof COOKIE_NAMES): string {
  return process.env.NODE_ENV === "production"
    ? COOKIE_NAMES[kind].production
    : COOKIE_NAMES[kind].local;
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

function cookieAttributes(maxAge: number): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

function createEncryptedCookie(
  kind: keyof typeof COOKIE_NAMES,
  payload: unknown,
  maxAge: number,
): string {
  const token = encodeURIComponent(sealPayload(payload));
  return `${cookieName(kind)}=${token}; ${cookieAttributes(maxAge)}`;
}

function clearEncryptedCookie(kind: keyof typeof COOKIE_NAMES): string {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${cookieName(kind)}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT${secure}`;
}

export function sealSession(
  session: AuthSession,
  secret = process.env.AVANTY_AUTH_COOKIE_SECRET,
): string {
  return sealPayload(SessionSchema.parse(session), secret);
}

export function openSession(
  token: string,
  secret = process.env.AVANTY_AUTH_COOKIE_SECRET,
): AuthSession | null {
  return openPayload(token, SessionSchema, secret);
}

export function readSessionCookie(request: Request): AuthSession | null {
  const token = readCookieHeader(request.headers.get("cookie"), cookieName("session"));
  if (!token) return null;
  return openSession(token);
}

export function createSessionCookie(session: AuthSession): string {
  return createEncryptedCookie("session", SessionSchema.parse(session), COOKIE_MAX_AGE_SECONDS);
}

export function clearSessionCookie(): string {
  return clearEncryptedCookie("session");
}

export function createOAuthAttemptCookie(attempt: OAuthAttempt): string {
  const validated = OAuthAttemptSchema.parse(attempt);
  const remainingSeconds = Math.max(
    1,
    Math.min(OAUTH_COOKIE_TTL_SECONDS, Math.floor((validated.expiresAt - Date.now()) / 1_000)),
  );
  return createEncryptedCookie("oauth", validated, remainingSeconds);
}

export function readOAuthAttemptCookie(request: Request): OAuthAttempt | null {
  const token = readCookieHeader(request.headers.get("cookie"), cookieName("oauth"));
  if (!token) return null;
  const attempt = openPayload(token, OAuthAttemptSchema);
  if (!attempt || attempt.expiresAt <= Date.now()) return null;
  return attempt;
}

export function clearOAuthAttemptCookie(): string {
  return clearEncryptedCookie("oauth");
}

export function createPendingMfaCookie(pending: PendingMfa): string {
  const validated = PendingMfaSchema.parse(pending);
  const remainingSeconds = Math.max(
    1,
    Math.min(MFA_PENDING_TTL_SECONDS, Math.floor((validated.expiresAt - Date.now()) / 1_000)),
  );
  return createEncryptedCookie("mfaPending", validated, remainingSeconds);
}

export function readPendingMfaCookie(request: Request): PendingMfa | null {
  const token = readCookieHeader(request.headers.get("cookie"), cookieName("mfaPending"));
  if (!token) return null;
  const pending = openPayload(token, PendingMfaSchema);
  if (!pending || pending.expiresAt <= Date.now()) return null;
  return pending;
}

export function clearPendingMfaCookie(): string {
  return clearEncryptedCookie("mfaPending");
}
