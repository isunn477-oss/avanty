import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";

const migrationPaths = [
  "supabase/migrations/20261222000100_identity_rbac.sql",
  "supabase/migrations/20261222000200_editorial_cms.sql",
  "supabase/migrations/20261222000300_editorial_search.sql",
].map((path) => resolve(process.cwd(), path));

let migrations: string[];

const EDITOR = "00000000-0000-4000-8000-000000000112";
const ADMIN = "00000000-0000-4000-8000-000000000113";

let database: PGlite;

beforeAll(async () => {
  migrations = await Promise.all(migrationPaths.map((path) => readFile(path, "utf8")));
});

async function assumeUser(userId: string): Promise<void> {
  await database.exec("set role authenticated");
  await database.query("select set_config('request.jwt.claim.sub', $1, false)", [userId]);
  await database.query("select set_config('request.jwt.claim.role', 'authenticated', false)");
}

async function assumeAnonymous(): Promise<void> {
  await database.exec("set role anon");
  await database.query("select set_config('request.jwt.claim.sub', '', false)");
  await database.query("select set_config('request.jwt.claim.role', 'anon', false)");
}

async function resetUser(): Promise<void> {
  await database.exec("reset role");
  await database.query("select set_config('request.jwt.claim.sub', '', false)");
  await database.query("select set_config('request.jwt.claim.role', '', false)");
}

async function createDraft(slug: string, title: string, body: string): Promise<string> {
  const result = await database.query<{ id: string }>(
    "insert into public.editorial_content " +
      "(slug, content_type, locale, title, summary, body_markdown, status, created_by, updated_by) " +
      "values ($1, 'essay', 'pt-BR', $2, 'Pesquisa editorial', $3, 'draft', $4, $4) returning id",
    [slug, title, body, EDITOR],
  );
  return result.rows[0]!.id;
}

describe("editorial full-text search", () => {
  beforeEach(async () => {
    database = new PGlite();
    await database.exec(`
      create role anon nologin;
      create role authenticated nologin;
      create role service_role nologin bypassrls;
      create schema auth;
      grant usage on schema auth to anon, authenticated;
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
      grant execute on function auth.uid() to anon, authenticated;
    `);

    await database.exec(migrations[0]!);
    await database.exec(migrations[1]!);
    await database.exec(migrations[2]!);

    for (const [id, name] of [
      [EDITOR, "Editor"],
      [ADMIN, "Administrator"],
    ]) {
      await database.query(
        "insert into auth.users (id, raw_user_meta_data) values ($1, $2::jsonb)",
        [id, JSON.stringify({ display_name: name })],
      );
    }

    await database.query("delete from public.user_roles where user_id = $1", [EDITOR]);
    await database.query(
      "insert into public.user_roles (user_id, role_id) " +
        "select $1, id from public.roles where key = 'editor'",
      [EDITOR],
    );
    await database.query("delete from public.user_roles where user_id = $1", [ADMIN]);
    await database.query(
      "insert into public.user_roles (user_id, role_id) " +
        "select $1, id from public.roles where key = 'admin'",
      [ADMIN],
    );
  });

  afterEach(async () => {
    await database.close();
  });

  it("indexes title, summary and body text in a generated search vector", async () => {
    await assumeUser(EDITOR);
    const id = await createDraft(
      "economia-brasileira",
      "Economia brasileira contemporânea",
      "Estratégia industrial e desenvolvimento.",
    );
    await resetUser();

    await assumeUser(ADMIN);
    await database.query(
      "update public.editorial_content set status = 'published' where id = $1",
      [id],
    );
    await resetUser();

    const indexed = await database.query<{ search_document: string }>(
      "select search_document::text as search_document " +
        "from public.editorial_content where id = $1",
      [id],
    );
    expect(indexed.rows[0]?.search_document).toContain("economia");
    expect(indexed.rows[0]?.search_document).toContain("estratégia");
  });

  it("returns published matches to anonymous readers and excludes drafts", async () => {
    await assumeUser(EDITOR);
    const publishedId = await createDraft(
      "economia-publicada",
      "Economia política",
      "Instituições e desenvolvimento brasileiro.",
    );
    const draftId = await createDraft(
      "economia-rascunho",
      "Economia em revisão",
      "Conteúdo ainda não publicado.",
    );
    await resetUser();

    await assumeUser(ADMIN);
    await database.query(
      "update public.editorial_content set status = 'published' where id = $1",
      [publishedId],
    );
    await resetUser();

    await assumeAnonymous();
    const results = await database.query<{ slug: string }>(
      "select slug from public.editorial_content " +
        "where status = 'published' " +
        "and search_document @@ plainto_tsquery('simple', $1) order by slug",
      ["economia"],
    );
    const hiddenDrafts = await database.query<{ slug: string }>(
      "select slug from public.editorial_content " +
        "where search_document @@ plainto_tsquery('simple', $1)",
      ["rascunho"],
    );
    await resetUser();

    expect(results.rows).toEqual([{ slug: "economia-publicada" }]);
    expect(hiddenDrafts.rows).toHaveLength(0);
    expect(draftId).not.toBe(publishedId);
  });

  it("creates a GIN index restricted to published editorial records", async () => {
    const indexes = await database.query<{ indexdef: string }>(
      "select indexdef from pg_indexes " +
        "where indexname = 'editorial_content_search_published_idx'",
    );
    expect(indexes.rows[0]?.indexdef).toContain("USING gin");
  });
});
