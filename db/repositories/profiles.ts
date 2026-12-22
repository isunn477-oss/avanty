import { eq } from "drizzle-orm";
import { z } from "zod";
import type { withAuthenticatedTransaction } from "../client.js";
import { profiles } from "../schema/identity.js";

type TransactionCallback = Parameters<typeof withAuthenticatedTransaction>[1];
type DatabaseTransaction = Parameters<TransactionCallback>[0];

const ProfileIdSchema = z.string().uuid();
const DisplayNameSchema = z.string().trim().min(1).max(80);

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
