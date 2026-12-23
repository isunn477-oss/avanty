import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";

const migrations = [
  "supabase/migrations/20261222000100_identity_rbac.sql",
  "supabase/migrations/20261222000200_editorial_cms.sql",
  "supabase/migrations/20261222000400_notifications.sql",
].map((path) => resolve(process.cwd(), path));

let migrationSql: string[];

beforeAll(async () => {
  migrationSql = await Promise.all(migrations.map((path) => readFile(path, "utf8")));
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

async function createDraft(slug: string): Promise<string> {
  const result = await database.query<{ id: string }>(
    `insert into public.editorial_content
      (slug, content_type, locale, title, summary, body_markdown, status, created_by, updated_by)
     values ($1, 'essay', 'pt-BR', 'Notification title', 'Summary', 'Body', 'draft', $2, $2)
     returning id`,
    [slug, EDITOR],
  );
  return result.rows[0]!.id;
}

describe("In-app notifications migration, editorial events and RLS", () => {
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

    for (const migration of migrationSql) await database.exec(migration);
    await createAuthUser(READER, "Reader");
    await createAuthUser(EDITOR, "Editor");
    await createAuthUser(ADMIN, "Administrator");
    await assignRole(EDITOR, "editor");
    await assignRole(ADMIN, "admin");
  });

  afterEach(async () => {
    await database.close();
  });

  it("notifies users with content.review permission when an editor submits a draft", async () => {
    const contentId = await createDraft("review-notification");

    await assumeUser(EDITOR);
    await database.query(
      "update public.editorial_content set status = 'review', updated_by = $1 where id = $2",
      [EDITOR, contentId],
    );
    await resetUser();

    const result = await database.query<{
      user_id: string;
      type: string;
      href: string;
      metadata: { contentId: string; slug: string };
    }>(
      "select user_id, type, href, metadata from public.notifications where metadata->>'contentId' = $1",
      [contentId],
    );

    expect(result.rows).toHaveLength(1);
    expect(result.rows[0]).toMatchObject({
      user_id: ADMIN,
      type: "editorial_review_requested",
      href: "/admin/conteudo/?status=review",
      metadata: { contentId, slug: "review-notification" },
    });
  });

  it("notifies the original author when an administrator publishes content", async () => {
    const contentId = await createDraft("published-notification");

    await assumeUser(ADMIN);
    await database.query(
      "update public.editorial_content set status = 'published', updated_by = $1 where id = $2",
      [ADMIN, contentId],
    );
    await resetUser();

    const result = await database.query<{
      user_id: string;
      type: string;
      title: string;
      href: string;
      read_at: Date | null;
    }>(
      "select user_id, type, title, href, read_at from public.notifications where metadata->>'contentId' = $1",
      [contentId],
    );

    expect(result.rows).toEqual([
      {
        user_id: EDITOR,
        type: "editorial_published",
        title: "Conteúdo publicado",
        href: "/biblioteca/",
        read_at: null,
      },
    ]);
  });

  it("does not create duplicate notifications when the editorial status is unchanged", async () => {
    const contentId = await createDraft("single-review-notification");

    await assumeUser(EDITOR);
    await database.query(
      "update public.editorial_content set status = 'review', updated_by = $1 where id = $2",
      [EDITOR, contentId],
    );
    await database.query(
      "update public.editorial_content set status = 'review', updated_by = $1 where id = $2",
      [EDITOR, contentId],
    );
    await resetUser();

    const result = await database.query<{ count: string }>(
      "select count(*)::text as count from public.notifications where metadata->>'contentId' = $1",
      [contentId],
    );

    expect(result.rows[0]?.count).toBe("1");
  });

  it("isolates inbox reads and read-state updates to the authenticated user", async () => {
    const contentId = await createDraft("notification-isolation");

    await assumeUser(EDITOR);
    await database.query(
      "update public.editorial_content set status = 'review', updated_by = $1 where id = $2",
      [EDITOR, contentId],
    );
    await resetUser();

    const notification = await database.query<{ id: string; user_id: string }>(
      "select id, user_id from public.notifications where user_id = $1",
      [ADMIN],
    );
    const notificationId = notification.rows[0]!.id;

    await assumeUser(ADMIN);
    const ownInbox = await database.query<{ id: string; user_id: string }>(
      "select id, user_id from public.notifications",
    );
    const changed = await database.query<{ id: string }>(
      "update public.notifications set read_at = now() where id = $1 returning id",
      [notificationId],
    );
    const otherInbox = await database.query<{ id: string }>(
      "select id from public.notifications where user_id = $1",
      [EDITOR],
    );
    const changedOther = await database.query<{ id: string }>(
      "update public.notifications set read_at = now() where user_id = $1 returning id",
      [EDITOR],
    );
    await resetUser();

    await expect(
      database.query("update public.notifications set user_id = $1 where id = $2", [
        READER,
        notificationId,
      ]),
    ).rejects.toThrow(/notification recipient is immutable|permission denied/i);
    await resetUser();

    expect(ownInbox.rows).toEqual([{ id: notificationId, user_id: ADMIN }]);
    expect(changed.rows).toHaveLength(1);
    expect(otherInbox.rows).toEqual([]);
    expect(changedOther.rows).toEqual([]);
  });

  it("does not allow clients or anonymous visitors to insert or read notifications", async () => {
    const contentId = await createDraft("notification-write-protection");
    await assumeUser(EDITOR);
    await database.query(
      "update public.editorial_content set status = 'review', updated_by = $1 where id = $2",
      [EDITOR, contentId],
    );

    await expect(
      database.query(
        "insert into public.notifications (user_id, type, title) values ($1, 'forged', 'Forged')",
        [EDITOR],
      ),
    ).rejects.toThrow(/permission denied/i);

    await resetUser();
    await assumeAnonymous();
    await expect(database.query("select id from public.notifications")).rejects.toThrow(
      /permission denied/i,
    );
    await resetUser();
  });
});
