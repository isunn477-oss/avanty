import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";

const migrationPath = resolve(
  process.cwd(),
  "supabase/migrations/20261222000500_private_storage.sql",
);
let migration: string;

beforeAll(async () => {
  migration = await readFile(migrationPath, "utf8");
});

const USER_A = "00000000-0000-4000-8000-000000000001";
const USER_B = "00000000-0000-4000-8000-000000000002";
let database: PGlite;

async function assumeUser(userId: string): Promise<void> {
  await database.exec("set role authenticated");
  await database.query("select set_config('request.jwt.claim.sub', $1, false)", [userId]);
  await database.query("select set_config('request.jwt.claim.role', 'authenticated', false)");
}

async function resetUser(): Promise<void> {
  await database.exec("reset role");
  await database.query("select set_config('request.jwt.claim.sub', '', false)");
  await database.query("select set_config('request.jwt.claim.role', '', false)");
}

describe("private Storage bucket and row-level security", () => {
  beforeEach(async () => {
    database = new PGlite();
    await database.exec(`
      create role anon nologin;
      create role authenticated nologin;
      create role service_role nologin bypassrls;
      create schema auth;
      create schema storage;
      grant usage on schema auth to anon, authenticated;
      grant usage on schema storage to authenticated;
      create table auth.users (id uuid primary key);
      create function auth.uid()
      returns uuid
      language sql
      stable
      as $$
        select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
      $$;
      grant execute on function auth.uid() to anon, authenticated;
      create table storage.buckets (
        id text primary key,
        name text not null,
        public boolean not null default false,
        file_size_limit bigint,
        allowed_mime_types text[]
      );
      create table storage.objects (
        id uuid primary key default gen_random_uuid(),
        bucket_id text not null references storage.buckets(id),
        name text not null,
        metadata jsonb not null default '{}'::jsonb,
        unique(bucket_id, name)
      );
      create function storage.foldername(object_name text)
      returns text[]
      language sql
      immutable
      as $$
        select array[split_part(object_name, '/', 1)]
      $$;
      grant execute on function storage.foldername(text) to authenticated;
      grant select, insert, update, delete on storage.objects to authenticated;
    `);
    await database.exec(migration);
  });

  afterEach(async () => {
    await database.close();
  });

  it("creates a private bucket with a strict size and MIME allowlist", async () => {
    const result = await database.query<{
      public: boolean;
      file_size_limit: string;
      allowed_mime_types: string[];
    }>(
      "select public, file_size_limit::text, allowed_mime_types from storage.buckets where id = 'avanty-private'",
    );

    expect(result.rows).toEqual([
      {
        public: false,
        file_size_limit: "5242880",
        allowed_mime_types: ["image/jpeg", "image/png", "image/webp"],
      },
    ]);
  });

  it("allows each authenticated user to insert and read only their own UUID folder", async () => {
    await assumeUser(USER_A);
    await database.query(
      "insert into storage.objects (bucket_id, name) values ('avanty-private', $1)",
      [USER_A + "/avatar.png"],
    );
    await resetUser();

    await assumeUser(USER_B);
    const hidden = await database.query<{ name: string }>(
      "select name from storage.objects where bucket_id = 'avanty-private'",
    );
    await expect(
      database.query(
        "insert into storage.objects (bucket_id, name) values ('avanty-private', $1)",
        [USER_A + "/forged.png"],
      ),
    ).rejects.toThrow(/row-level security/i);
    await database.query(
      "insert into storage.objects (bucket_id, name) values ('avanty-private', $1)",
      [USER_B + "/avatar.webp"],
    );
    const own = await database.query<{ name: string }>(
      "select name from storage.objects where bucket_id = 'avanty-private'",
    );
    await resetUser();

    expect(hidden.rows).toEqual([]);
    expect(own.rows).toEqual([{ name: USER_B + "/avatar.webp" }]);
  });

  it("prevents authenticated users from moving or deleting another user's objects", async () => {
    await assumeUser(USER_A);
    await database.query(
      "insert into storage.objects (bucket_id, name) values ('avanty-private', $1)",
      [USER_A + "/private.png"],
    );
    await resetUser();

    await assumeUser(USER_B);
    const changed = await database.query(
      "update storage.objects set name = $1 where name = $2 returning id",
      [USER_B + "/stolen.png", USER_A + "/private.png"],
    );
    const deleted = await database.query(
      "delete from storage.objects where name = $1 returning id",
      [USER_A + "/private.png"],
    );
    await resetUser();

    expect(changed.rows).toEqual([]);
    expect(deleted.rows).toEqual([]);
  });
});
