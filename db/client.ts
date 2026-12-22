import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { sql } from "drizzle-orm";
import { z } from "zod";
import * as schema from "./schema/index.js";

const UserIdSchema = z.string().uuid();

export class DatabaseUnavailableError extends Error {
  constructor() {
    super("The PostgreSQL database is not configured for this environment.");
    this.name = "DatabaseUnavailableError";
  }
}

const AuthenticatedPrincipalSchema = z.object({
  userId: UserIdSchema,
});

type Database = ReturnType<typeof createDatabase>;
type DatabaseTransaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

let connection: ReturnType<typeof postgres> | undefined;
let database: Database | undefined;

function createDatabase() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new DatabaseUnavailableError();
  }

  connection = postgres(connectionString, {
    max: 1,
    prepare: false,
    idle_timeout: 20,
    connect_timeout: 10,
  });

  return drizzle(connection, { schema });
}

function getDatabase(): Database {
  if (!database) {
    database = createDatabase();
  }
  return database;
}

/**
 * Runs application queries with a transaction-local authenticated role and
 * Supabase-compatible JWT subject claim. Callers must supply a user ID derived
 * from a verified access token, never from an untrusted request body.
 */
export async function withAuthenticatedTransaction<T>(
  principal: { userId: string },
  operation: (transaction: DatabaseTransaction) => Promise<T>,
): Promise<T> {
  const { userId } = AuthenticatedPrincipalSchema.parse(principal);
  return getDatabase().transaction(async (transaction) => {
    await transaction.execute(sql.raw("set local role authenticated"));
    await transaction.execute(sql`select set_config('request.jwt.claim.sub', ${userId}, true)`);
    await transaction.execute(
      sql`select set_config('request.jwt.claim.role', 'authenticated', true)`,
    );
    return operation(transaction);
  });
}

export async function withAnonymousTransaction<T>(
  operation: (transaction: DatabaseTransaction) => Promise<T>,
): Promise<T> {
  return getDatabase().transaction(async (transaction) => {
    await transaction.execute(sql.raw("set local role anon"));
    await transaction.execute(sql`select set_config('request.jwt.claim.sub', '', true)`);
    await transaction.execute(sql`select set_config('request.jwt.claim.role', 'anon', true)`);
    return operation(transaction);
  });
}

export async function probeDatabase(): Promise<boolean> {
  try {
    await getDatabase().execute(sql`select 1`);
    return true;
  } catch {
    return false;
  }
}

export async function closeDatabaseConnection(): Promise<void> {
  if (connection) {
    await connection.end({ timeout: 5 });
    connection = undefined;
    database = undefined;
  }
}
