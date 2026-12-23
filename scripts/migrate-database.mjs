import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import postgres from "postgres";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const migrationsDirectory = join(root, "supabase", "migrations");
const connectionString = process.env.DATABASE_MIGRATION_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_MIGRATION_URL is required. Use a protected database-owner connection; never expose it to the browser.",
  );
}

const client = postgres(connectionString, {
  max: 1,
  prepare: false,
  idle_timeout: 20,
  connect_timeout: 10,
});

async function listMigrationFiles() {
  const files = (await readdir(migrationsDirectory))
    .filter((file) => /^\d{14}_[a-z0-9_-]+\.sql$/i.test(file))
    .sort();

  if (files.length === 0) {
    throw new Error("No timestamped SQL migrations were found.");
  }

  return files;
}

async function readAppliedMigrations() {
  const [ledger] = await client`
    select to_regclass('private.schema_migrations') as ledger
  `;

  if (!ledger?.ledger) {
    return new Map();
  }

  const rows = await client`
    select version, checksum, applied_at
    from private.schema_migrations
    order by version
  `;

  return new Map(rows.map((row) => [row.version, row]));
}

async function showMigrationStatus(files) {
  const applied = await readAppliedMigrations();

  for (const file of files) {
    process.stdout.write(`${applied.has(file) ? "APPLIED" : "PENDING"} ${file}\n`);
  }
}

async function ensureMigrationLedger() {
  await client.unsafe("create schema if not exists private");
  await client.unsafe("revoke all on schema private from public, anon, authenticated");
  await client.unsafe(`
    create table if not exists private.schema_migrations (
      version text primary key,
      checksum char(64) not null,
      applied_at timestamptz not null default now()
    )
  `);
}

async function applyMigrations(files) {
  await ensureMigrationLedger();
  const applied = await readAppliedMigrations();

  for (const file of files) {
    const source = await readFile(join(migrationsDirectory, file), "utf8");
    const checksum = createHash("sha256").update(source).digest("hex");
    const existing = applied.get(file);

    if (existing) {
      if (existing.checksum !== checksum) {
        throw new Error(
          `Migration checksum mismatch for ${file}. Applied migrations are immutable; create a new migration instead.`,
        );
      }
      process.stdout.write(`SKIP ${file}\n`);
      continue;
    }

    await client.begin(async (transaction) => {
      await transaction`select pg_advisory_xact_lock(7142012)`;
      const [lockedExisting] = await transaction`
        select checksum
        from private.schema_migrations
        where version = ${file}
      `;

      if (lockedExisting) {
        if (lockedExisting.checksum !== checksum) {
          throw new Error(`Migration checksum mismatch for ${file}.`);
        }
        return;
      }

      await transaction.unsafe(source, [], { simple: true });
      await transaction`
        insert into private.schema_migrations (version, checksum)
        values (${file}, ${checksum})
      `;
    });

    process.stdout.write(`APPLIED ${file}\n`);
  }
}

async function main() {
  const files = await listMigrationFiles();

  if (process.argv.includes("--status")) {
    await showMigrationStatus(files);
    return;
  }

  await applyMigrations(files);
}

try {
  await main();
} finally {
  await client.end({ timeout: 5 });
}
