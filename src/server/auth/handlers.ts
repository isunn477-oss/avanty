import { z } from "zod";
import { problemResponse } from "../http/problem.js";
import {
  clearSessionCookie,
  createSessionCookie,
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

const RecoverySchema = z.object({
  email: z.string().trim().email().max(254),
});

const VerifySchema = z.object({
  tokenHash: z.string().trim().min(16).max(512),
  type: z.enum(["email", "signup", "recovery"]),
});

const PasswordUpdateSchema = z.object({
  password: z.string().min(12).max(256),
});

const ProviderSessionSchema = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1),
  expires_in: z.number().positive(),
});

const ProviderUserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email().optional(),
});

const ProfileSchema = z.array(
  z.object({
    display_name: z.string(),
  }),
);

const RoleRowsSchema = z.array(
  z.object({
    roles: z.union([z.object({ key: z.string() }), z.array(z.object({ key: z.string() })).min(1)]),
  }),
);

const AllowedRoleSchema = z.enum(["reader", "member", "editor", "admin"]);

const MAX_BODY_BYTES = 8_1ֻǱ˞