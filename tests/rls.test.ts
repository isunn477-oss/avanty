import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";

const migrationPath = resolve(
  process.cwd(),
  "supabase/migrations/20261222000100_identity_rbac.sql",
);
let migrationSql: string;

beforeAll(async () => {
  migrationSql = await readFile(migrationPath, "utf8");
});

const USER_A = "00000000-0000-4000-8000-000000000001";
const USER_B = "00000000-0000-4000-8000-000000000002";
const ADMIN = "00000000-0000-4000-8000-000000000003";

let database: PGlite;

async function createAuthUser(id: string, displayName: string): Promise<void> {
  await database.query(
    "insert into auth.users (id, raw_user_meta_data) values ($1, $2::jsonb)",
    [id, JSON.stringify({ display_name: displayName })],
  );
}

async function assumeUser(userId: string): Promise<void> {
  await database.exec("set role authenticated");
  await database.query(
    "select set_config('request.jwt.claim.sub', $1, false)",
    [userId],
  );
}

async function resetUser(): Promise<void> {
  await database.exec("reset role");
  await database.query("select set_config('request.jwt.claim.sub', '', false)");
}

describe("PostgreSQL identity and RLS migrations", () => {
  beforeEach(async () => {
    database = new PGlite();
    await database.exec(`
      create role anon nologin;
      create role authenticated nologin;
      create role service_role nologin bypassrls;
      create schema auth;
      grant usage on schema auth to authenticated;
      create table auth.users (
        id uuid primary key,
        raw_user_meta_data jsonb not null default '{}'::jsonb
      );
      create function auth.uid()
      returns uuid
      language sql
      stable
      as $$
        select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
      $$;
      grant execute on function auth.uid() to authenticated;
    `);
    await database.exec(migrationSql);
    await createAuthUser(USER_A, "Leitor A");
    await createAuthUser(USER_B, "Leitor B");
    await createAuthUser(ADMIN, "Administrador");
  });

  afterEach(async () => {
    await database.close();
  });

  it("creates profiles and the reader role automatically for new identities", async () => {
    const profiles = await database.query<{ id: string; display_name: string }>(
      "select id, display_name from public.profiles order by id",
    );
    const grants = await database.query<{ user_id: string; role_key: string }>(`
      select ur.user_id, r.key as role_key
      from public.user_roles ur
      join public.roles r on r.id = ur.role_id
      order by ur.user_id
    `);

    expect(profiles.rows).toHaveLength(3);
    expect(profiles.rows.find((profile) => profile.id === USER_A)?.display_name).toBe(
      "Leitor A",
    );
    expect(grants.rows).toHaveLength(3);
    expect(grants.rows.every((grant) => grant.role_key === "reader")).toBe(true);
  });

  it("restricts profile reads and updates to the authenticated user", async () => {
    await assumeUser(USER_A);

    const visible = await database.query<{ id: string }>(
      "select id from public.profiles order by id",
    );
    const changed = await database.query<{ id: string }>(
      "update public.profiles set display_name = 'Acesso indevido' where id = $1 returning id",
      [USER_B],
    );
    const ownChange = await database.query<{ id: string; display_name: string }>(
      "update public.profiles set display_name = 'Nome atualizado' where id = $1 returning id, display_name",
      [USER_A],
    );

    await resetUser();

    expect(visible.rows.map((profile) => profile.id)).toEqual([USER_A]);
    expect(changed.rows).toHaveLength(0);
    expect(ownChange.rows[0]?.display_name).toBe("Nome atualizado");
  });

  it("prevents a user from granting themselves an elevated role", async () => {
    await assumeUser(USER_A);

    await expect(
      database.query(
        "insert into public.user_roles (user_id, role_id) select $1, id from public.roles where key = 'admin'",
        [USER_A],
      ),
    ).rejects.toThrow(/permission denied/i);

    await resetUser();
  });

  it("evaluates permissions from server-controlled role assignments", async () => {
    await database.query(
      "insert into public.user_roles (user_id, role_id) select $1, id from public.roles where key = 'admin'",
      [ADMIN],
    );

    await assumeUser(USER_A);
    const readerCheck = await database.query<{ allowed: boolean }>(
      "select public.has_permission('content.read') as allowed",
    );
    const readerAdminCheck = await database.query<{ allowed: boolean }>(
      "select public.has_permission('users.manage') as allowed",
    );
    await resetUser();

    await assumeUser(ADMIN);
    const adminCheck = await database.query<{ allowed: boolean }>(
      "select public.has_permission('users.manage') as allowed",
    );
    await resetUser();

    expect(readerCheck.rows[0]?.allowed).toBe(true);
    expect(readerAdminCheck.rows[0]?.allowed).toBe(false);
    expect(adminCheck.rows[0]?.allowed).toBe(true);
  });
});
