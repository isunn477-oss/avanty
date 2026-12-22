import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";

const identityMigration = resolve(
  process.cwd(),
  "supabase/migrations/20261222000100_identity_rbac.sql",
);
const cmsMigration = resolve(
  process.cwd(),
  "supabase/migrations/20261222000200_editorial_cms.sql",
);
let identitySql: string;
let cmsSql: string;

const READER = "00000000-0000-4000-8000-000000000101";
const EDITOR = "00000000-0000-4000-8000-000000000102";

const PUBLISHED = "00000000-0000-4000-8000-000000000201";
const DRAFT = "00000000-0000-4000-8000-000000000202";

let database: PGlite;

beforeAll(async () => {
  identitySql = await readFile(identityMigration, "utf8");
  cmsSql = await readFile(cmsMigration, "utf8");
});

async function createAuthUser(id: string, displayName: string): Promise<void> {
  await database.query(
    "insert into auth.users (id, raw_user_meta_data) values ($1, $2::jsonb)",
    [id, JSON.stringify({ display_name: displayName })],
  );
}

async function assumeRole(role: "anon" | "authenticated", userId?: string): Promise<void> {
  await database.exec("reset role");
  await database.exec(`set role ${role}`);
  if (userId) {
    await database.query(
      "select set_config('request.jwt.claim.sub', $1, false)",
      [userId],
    );
  } else {
    await database.query("select set_config('request.jwt.claim.sub', '', false)");
  }
}

async function resetRole(): Promise<void> {
  await database.exec("reset role");
  await database.query("select set_config('request.jwt.claim.sub', '', false)");
}

describe("PostgreSQL CMS migration and RLS", () => {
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

    await database.exec(identitySql);
    await database.exec(cmsSql);
    await createAuthUser(READER, "Leitor CMS");
    await createAuthUser(EDITOR, "Editor CMS");

    await database.query(
      "insert into public.user_roles (user_id, role_id) select $1, id from public.roles where key = 'editor'",
      [EDITOR],
    );

    await database.query(
      "insert into public.content (id, slug, title, excerpt, body, status, author_id, published_at) values ($1, 'artigo-publicado', 'Artigo publicado', 'Resumo público', 'Corpo público', 'published', $2, now())",
      [PUBLISHED, EDITOR],
    );
    await database.query(
      "insert into public.content (id, slug, title, excerpt, body, status, author_id) values ($1, 'rascunho-privado', 'Rascunho privado', 'Resumo privado', 'Corpo privado', 'draft', $2)",
      [DRAFT, EDITOR],
    );
  });

  afterEach(async () => {
    await database.close();
  });

  it("allows anonymous reads of published content only", async () => {
    await assumeRole("anon");

    const result = await database.query<{ slug: string }>(
      "select slug from public.content order by slug",
    );

    await resetRole();
    expect(result.rows.map((row) => row.slug)).toEqual(["artigo-publicado"]);
  });

  it("prevents anonymous and reader identities from creating drafts", async () => {
    await assumeRole("anon");
    await expect(
      database.query(
        "insert into public.content (slug, title, excerpt, body, author_id) values ('anonico', 'Inválido', '', '', $1)",
        [READER],
      ),
    ).rejects.toThrow(/permission denied/i);
    await resetRole();

    await assumeRole("authenticated", READER);
    await expect(
      database.query(
        "insert into public.content (slug, title, excerpt, body, author_id) values ('leitor', 'Inválido', '', '', $1)",
        [READER],
      ),
    ).rejects.toThrow(/row-level security/i);
    await resetRole();
  });

  it("allows editors to create drafts and append immutable versions", async () => {
    await assumeRole("authenticated", EDITOR);

    const created = await database.query<{ id: string; version: number }>(
      "insert into public.content (slug, title, excerpt, body, author_id) values ('novo-rascunho', 'Novo rascunho', 'Resumo', 'Corpo', $1) returning id, version",
      [EDITOR],
    );

    const id = created.rows[0]?.id;
    expect(id).toBeTruthy();
    await database.query(
      "insert into public.content_versions (content_id, version, title, excerpt, body, status, changed_by, change_note) values ($1, 1, 'Novo rascunho', 'Resumo', 'Corpo', 'draft', $2, 'Criação')",
      [id, EDITOR],
    );

    const versions = await database.query<{ version: number }>(
      "select version from public.content_versions where content_id = $1",
      [id],
    );

    await expect(
      database.query(
        "update public.content_versions set title = 'Histórico alterado' where content_id = $1",
        [id],
      ),
    ).rejects.toThrow(/permission denied/i);

    await resetRole();
    expect(versions.rows).toEqual([{ version: 1 }]);
  });

  it("requires content.publish before an editor can publish and then exposes the record publicly", async () => {
    await assumeRole("authenticated", EDITOR);
    await database.query(
      "update public.content set status = 'published', published_at = now(), version = version + 1 where id = $1",
      [DRAFT],
    );
    await resetRole();

    await assumeRole("anon");
    const visible = await database.query<{ slug: string }>(
      "select slug from public.content where id = $1",
      [DRAFT],
    );
    await resetRole();

    expect(visible.rows[0]?.slug).toBe("rascunho-privado");
  });

  it("keeps draft previews limited to their author or an editor", async () => {
    await assumeRole("authenticated", READER);
    const readerView = await database.query<{ id: string }>(
      "select id from public.content where slug = 'rascunho-privado'",
    );
    await resetRole();

    await assumeRole("authenticated", EDITOR);
    const editorView = await database.query<{ id: string }>(
      "select id from public.content where slug = 'rascunho-privado'",
    );
    await resetRole();

    expect(readerView.rows).toHaveLength(0);
    expect(editorView.rows).toHaveLength(1);
  });
});
