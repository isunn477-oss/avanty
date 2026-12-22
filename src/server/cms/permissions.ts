import { sql } from "drizzle-orm";
import type { DatabaseTransaction } from "../../../db/client.js";

export type CmsPermission = "content.create" | "content.update" | "content.publish";

export async function hasCmsPermission(
  transaction: DatabaseTransaction,
  permission: CmsPermission,
): Promise<boolean> {
  const result = await transaction.execute(
    sql<{ allowed: boolean }>`select public.has_permission(${permission}) as allowed`,
  );
  const rows = result as unknown as Array<{ allowed: boolean }>;
  return rows[0]?.allowed === true;
}
