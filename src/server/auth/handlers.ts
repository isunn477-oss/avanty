import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { problemResponse } from "../http/problem.js";
import {
  clearOAuthAttemptCookie,
  clearPendingMfaCookie,
  clearSessionCookie,
  createOAuthAttemptCookie,
  createPendingMfaCookie,
  createSessionCookie,
  readOAuthAttemptCookie,
  readPendingMfaCookie,
  readSessionCookie,
  type AuthSession,
} from "./session.js";
import {
  getSupabaseConfig,
  SupabaseConfigurationError,
  SupabaseRequestError,
  supabaseAuthRequest,
  supabaseRestRequest,
  type SupabaseConfig,
} from "./supabase.js";

const LoginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(8).max(256),
});

const SignupSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(12).max(256),
  displayName: z.string().trim().min(1).max(80),
});

const VerifySchema = z.object({
  tokenHash: z.string().trim().min(16).max(512),
  type: z.enum(["email", "signup", "recovery"]),
});

const PasswordUpdateSchema = z.object({
  password: z.string().min(12).max(256),
});

const RecoverySchema = z.object({
  email: z.string().trim().email().max(254),
});

const MfaVerifySchema = z.object({
  factorId: z.string().uuid(),
  code: z.string().regex(/^\d{6}$/),
});

const MfaEnrollSchema = z.object({
  friendlyName: z.string().trim().min(1).max(80).default("AVANTY Authenticator"),
});

const MfaChallengeSchema = z.object({
  id: z.string().uuid(),
});

const MfaEnrollResponseSchema = z.object({
  id: z.string().uuid(),
  type: z.literal("totp"),
  friendly_name: z.string().nullable().optional(),
  totp: z.object({
    qr_code: z.string().min(1),
    secret: z.string().min(1),
    uri: z.string().min(1),
  }),
});

const ProviderSessionSchema = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1),
  expires_in: z.number().positive(),
});

const ProviderUserSchema = z.object({
  id: z.string().uuid(),
  email: z.string...[truncated]