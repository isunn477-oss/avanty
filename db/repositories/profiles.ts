import { eq } from "drizzle-orm";
import { z } from "zod";
import type { withAuthenticatedTransaction } from "../client.js";
import { profiles } from "../schema/identity.js";

type TransactionCallback = Parameters<typeof withAuthenticatedTransaction>[1];
type DatabaseTransaction = Parameters<TransactionCallback>[0];

const ProfileIdSchema = z.string().uuid();
const DisplayNameSchema = z.string().trim().min(1).max(80);
const StorageAvatarReferenceSchema = z
  .string()
  .regex(
    /^storage:\/\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(?:jpg|png|webp)$/i,
  );

export const ProfileUpdateSchema = z
  .object({
    displayName: DisplayNameSchema.optional(),
    avatarUrl: z
      .union([
        z
          .string()
          .url()
          .max(2_048)
          .refine((value) => new URL(value).protocol === "https:", "Avatar URL must use HTTPS."),
        StorageAvatarReferenceSchema,
      ])
      .nullable()
      .optional(),
  })
  .strict()
  .refine((value) => Object.values(value).some((entry) => entry !== undefined), {
    message: "At least one profile field must be supplied.",
  });

export type ProfileUpdateInput = z.infer<typeof ProfileUpdateSchema>;

export function createProfileRepository(transaction: DatabaseTransaction) {
  return {
    async findByUserId(userId: string) {
      const id = ProfileIdSchema.parse(userId);
      const [profile] = await transaction
        .select()
        .from(profiles)
        .where(eq(profiles.id, id))
        .limit(1);

      return profile ?? null;
    },

    async updateProfile(userId: string, input: ProfileUpdateInput) {
      const id = ProfileIdSchema.parse(userId);
      const safeInput = ProfileUpdateSchema.parse(input);
      const [profile] = await transaction
        .update(profiles)
        .set(safeInput)
        .where(eq(profiles.id, id))
        .returning();

      return profile ?? null;
    },

    async updateDisplayName(userId: string, displayName: string) {
      const id = ProfileIdSchema.parse(userId);
      const safeDisplayName = DisplayNameSchema.parse(displayName);
      const [profile] = await transaction
        .update(profiles)
        .set({ displayName: safeDisplayName })
        .where(eq(profiles.id, id))
        .returning();

      return profile ?? null;
    },
  };
}
