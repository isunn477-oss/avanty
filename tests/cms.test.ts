import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";

const identityMigrationPath = resolve(
  process.cwd(),
  "supabase/migrations/20261222000100_identity_rbac.sql",
);
const cmsMigrationPath = resolve(
  process.cwd(),
  "supabase/migrations/20261222000200_editorial_cms.sql",
);
let identityMigration: string;
let cmsMigration: string;

beforeAll(async () => {
  identityMigration = await readFile(identityMigrationPath, "utf8");
  cmsMigration = await readFile(cmsMigrationPath, "utf8");
});

const READER = "00000000-0000-4000-8000-000000000001";
const EDITOR = "00000000-0000-4000-8000-000000000002";
const ADMIN = "00000000-0000-4000-8000-000000000003";

let database: PGlite;

async function createAuthUser(id: string, displayName: string): Promise<void> {
  await database.query("insert into auth.users (id, raw_user_meta_data) values ($1, $2::jsonb)", [
    id,
    JSON.stringify({ display_name: displayName }),
  ]);
}

async function assignRole(userId: string, roleKey: string): Promise<void> {
  await database.query("delete from public.user_roles where user_id = $1", [userId]);
  await database.query(
    "insert into public.user_roles (user_id, role_id) select $1, id from public.roles where key = $2",
    [userId, roleKey],
  );
}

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

async function createDraft(slug: string, userId = EDITOR): Promise<string> {
  const result = await database.query<{ id: string }>(
    `insert into public.editorial_content
      (slug, content_type, locale, title, summary, body_markdown, status, created_by, updated_by)
     values ($1, 'essay', 'pt-BR', 'Draft title', 'Short summary', 'Initial text', 'draft', $2, $2)
     returning id`,
    [slug, userId],
  );
  return result.rows[0]!.id;
}

describe("Editorial CMS migration, workflow and RLS", () => {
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
    await database.exec(identityMigration);
    await database.exec(cmsMigration);
    await createAuthUser(READER, "Reader");
    await createAuthUser(EDITOR, "Editor");
    await createAuthUser(ADMIN, "Administrator");
    await assignRole(EDITOR, "editor");
    await assignRole(ADMIN, "admin");
  });

  afterEach(async () => {
    await database.close();
  });

  it("lets anonymous readers see only published editorial records", async () => {
    await createDraft("public-draft");
    const publishedId = await createDraft("public-essay");
    await assumeUser(ADMIN);
    await database.query(
      "update public.editorial_content set status = 'published' where id = $1",
      [publishedId],
    );
    await resetUser();

    await assumeAnonymous();
    const rows = await database.query<{ slug: string; status: string }>(
      "select slug, status from public.editorial_content order by slug",
    );
    const publicVersions = await database.query<{ revision: number; status: string }>(
      "select revision, status from public.editorial_content_versions where content_id = $1 order by revision",
      [publishedId],
    );
    await resetUser();

    expect(rows.rows).toEqual([{ slug: "public-essay", status: "published" }]);
    expect(publicVersions.rows).toEqual([{ revision: 2, status: "published" }]);
  });

  it("allows editors to create and revise drafts with immutable revision snapshots", async () => {
    await assumeUser(EDITOR);
    const draftId = await createDraft("draft-history");
    await database.exec("begin");
    await database.query("select set_config('avanty.editorial_change_note', $1, true)", [
      "Corrected an historical date after source review",
    ]);
    await database.query(
      "update public.editorial_content set title = 'Second title', body_markdown = 'Revised body' where id = $1",
      [draftId],
    );
    await database.exec("commit");
    const versions = await database.query<{ revision: number; title: string; change_note: string }>(
      "select revision, title, change_note from public.editorial_content_versions where content_id = $1 order by revision",
      [draftId],
    );
    const current = await database.query<{ title: string; updated_by: string; created_by: string }>(
      "select title, updated_by, created_by from public.editorial_content where id = $1",
      [draftId],
    );
    await resetUser();

    expect(versions.rows).toEqual([
      { revision: 1, title: "Draft title", change_note: "Initial draft" },
      {
        revision: 2,
        title: "Second title",
        change_note: "Corrected an historical date after source review",
      },
    ]);
    expect(current.rows[0]?.title).toBe("Second title");
    expect(current.rows[0]?.updated_by).toBe(EDITOR);
    expect(current.rows[0]?.created_by).toBe(EDITOR);
  });

  it("blocks editors from publishing or archiving records", async () => {
    await assumeUser(EDITOR);
    const draftId = await createDraft("editor-cannot-publish");

    await expect(
      database.query(
        "update public.editorial_content set status = 'published' where id = $1",
        [draftId],
      ),
    ).rejects.toThrow(/publish permission|row-level security/i);

    await expect(
      database.query(
        "update public.editorial_content set status = 'archived' where id = $1",
        [draftId],
      ),
    ).rejects.toThrow(/archive permission|row-level security/i);

    await resetUser();
  });

  it("allows an administrator to publish and records the transition in version history", async () => {
    const draftId = await createDraft("admin-publication");

    await assumeUser(ADMIN);
    const published = await database.query<{ status: string; published_at: Date | null }>(
      "update public.editorial_content set status = 'published' where id = $1 returning status, published_at",
      [draftId],
    );
    const versions = await database.query<{ revision: number; status: string }>(
      "select revision, status from public.editorial_content_versions where content_id = $1 order by revision",
      [draftId],
    );
    await resetUser();

    expect(published.rows[0]?.status).toBe("published");
    expect(published.rows[0]?.published_at).not.toBeNull();
    expect(versions.rows).toEqual([
      { revision: 1, status: "draft" },
      { revision: 2, status: "published" },
    ]);
  });

  it("does not let an editor rewrite the original author identity", async () => {
    await assumeUser(EDITOR);
    const draftId = await createDraft("author-is-immutable");
    await database.query(
      "update public.editorial_content set created_by = $1 where id = $2",
      [READER, draftId],
    );
    const row = await database.query<{ created_by: string }>(
      "select created_by from public.editorial_content where id = $1",
      [draftId],
    );
    await resetUser();

    expect(row.rows[0]?.created_by).toBe(EDITOR);
  });

  it("enforces unique slugs and validates editorial status values", async () => {
    await createDraft("unique-slug");
    await expect(createDraft("unique-slug")).rejects.toThrow(/unique/i);
    await expect(
      database.query(
        "insert into public.editorial_content (slug, content_type, locale, title, status, created_by, updated_by) values ('invalid-status', 'essay', 'pt-BR', 'Title', 'deleted', $1, $1)",
        [EDITOR],
      ),
    ).rejects.toThrow(/check constraint/i);
  });
});
