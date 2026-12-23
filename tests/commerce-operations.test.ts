import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";

const migrations = [
  "supabase/migrations/20261222000100_identity_rbac.sql",
  "supabase/migrations/20261222000200_editorial_cms.sql",
  "supabase/migrations/20261222000400_notifications.sql",
  "supabase/migrations/20261223000100_commerce_operations.sql",
].map((path) => resolve(process.cwd(), path));

let migrationSql: string[];

beforeAll(async () => {
  migrationSql = await Promise.all(migrations.map((path) => readFile(path, "utf8")));
});

const USER_A = "00000000-0000-4000-8000-000000000001";
const USER_B = "00000000-0000-4000-8000-000000000002";
const ADMIN = "00000000-0000-4000-8000-000000000003";
const PRODUCT = "10000000-0000-4000-8000-000000000001";
const VARIANT = "20000000-0000-4000-8000-000000000001";

let database: PGlite;

async function createAuthUser(id: string, displayName: string): Promise<void> {
  await database.query("insert into auth.users (id, raw_user_meta_data) values ($1, $2::jsonb)", [
    id,
    JSON.stringify({ display_name: displayName }),
  ]);
}

async function assumeUser(userId: string): Promise<void> {
  await database.exec("set role authenticated");
  await database.query("select set_config('request.jwt.claim.sub', $1, false)", [userId]);
  await database.query("select set_config('request.jwt.claim.role', 'authenticated', false)");
}

async function assumeServiceRole(): Promise<void> {
  await database.exec("set role service_role");
  await database.query("select set_config('request.jwt.claim.sub', '', false)");
  await database.query("select set_config('request.jwt.claim.role', 'service_role', false)");
}

async function resetRole(): Promise<void> {
  await database.exec("reset role");
  await database.query("select set_config('request.jwt.claim.sub', '', false)");
  await database.query("select set_config('request.jwt.claim.role', '', false)");
}

describe("Commerce, payments, audit and privacy migration", () => {
  beforeEach(async () => {
    database = new PGlite();

    await database.exec(
      "create role anon nologin; " +
        "create role authenticated nologin; " +
        "create role service_role nologin bypassrls; " +
        "create schema auth; " +
        "grant usage on schema auth to anon, authenticated; " +
        "create table auth.users (id uuid primary key, raw_user_meta_data jsonb not null default '{}'::jsonb); " +
        "create function auth.uid() returns uuid language sql stable as $$ " +
        "select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$; " +
        "grant execute on function auth.uid() to anon, authenticated;",
    );

    for (const migration of migrationSql) {
      await database.exec(migration);
    }

    await createAuthUser(USER_A, "Customer A");
    await createAuthUser(USER_B, "Customer B");
    await createAuthUser(ADMIN, "Administrator");

    await database.query(
      "insert into public.user_roles (user_id, role_id) select $1, id from public.roles where key = 'admin'",
      [ADMIN],
    );

    await database.query(
      "insert into public.products (id, slug, name, description, active) values ($1, 'strategic-guide', 'Strategic Guide', 'Editorial product', true)",
      [PRODUCT],
    );

    await database.query(
      "insert into public.product_variants (id, product_id, sku, name, price_minor, currency, inventory, active) values ($1, $2, 'GUIDE-001', 'Digital edition', 1250, 'BRL', 5, true)",
      [VARIANT, PRODUCT],
    );
  });

  afterEach(async () => {
    await database.close();
  });

  it("exposes only active catalogue items to anonymous visitors", async () => {
    await database.query(
      "insert into public.products (slug, name, active) values ('hidden-product', 'Hidden Product', false)",
    );

    await database.exec("set role anon");

    const visible = await database.query<{ slug: string }>(
      "select slug from public.products order by slug",
    );
    const variants = await database.query<{ sku: string }>(
      "select sku from public.product_variants",
    );

    await resetRole();

    expect(visible.rows).toEqual([{ slug: "strategic-guide" }]);
    expect(variants.rows).toEqual([{ sku: "GUIDE-001" }]);
  });

  it("isolates carts, reserves inventory and creates an idempotent order", async () => {
    await assumeUser(USER_A);
    await database.query("insert into public.carts (user_id) values ($1)", [USER_A]);
    await database.query(
      "insert into public.cart_items (user_id, variant_id, quantity) values ($1, $2, 2)",
      [USER_A, VARIANT],
    );

    const foreignCart = await database.query<{ user_id: string }>(
      "select user_id from public.carts where user_id = $1",
      [USER_B],
    );

    await expect(
      database.query("insert into public.carts (user_id) values ($1)", [USER_B]),
    ).rejects.toThrow(/row-level security/i);

    const checkout = await database.query<{
      result: {
        orderId: string;
        totalMinor: number;
        currency: string;
        status: string;
        preferenceId: string | null;
        checkoutUrl: string | null;
        items: Array<{ quantity: number; unitPriceMinor: number }>;
      };
    }>("select public.avanty_create_checkout_order('checkout-key-0001') as result");

    const order = checkout.rows[0]!.result;
    const retry = await database.query<{
      result: { orderId: string; totalMinor: number; status: string };
    }>("select public.avanty_create_checkout_order('checkout-key-0001') as result");
    const stock = await database.query<{ inventory: number }>(
      "select inventory from public.product_variants where id = $1",
      [VARIANT],
    );

    await resetRole();

    expect(foreignCart.rows).toEqual([]);
    expect(order).toMatchObject({
      totalMinor: 2500,
      currency: "BRL",
      status: "pending_payment",
      preferenceId: null,
      checkoutUrl: null,
    });
    expect(order.items).toMatchObject([{ quantity: 2, unitPriceMinor: 1250 }]);
    expect(retry.rows[0]?.result).toMatchObject({
      orderId: order.orderId,
      totalMinor: 2500,
      status: "pending_payment",
    });
    expect(stock.rows[0]?.inventory).toBe(3);
  });

  it("allows only an authenticated owner to read their order and prevents client payment-state changes", async () => {
    await assumeUser(USER_A);
    await database.query("insert into public.carts (user_id) values ($1)", [USER_A]);
    await database.query(
      "insert into public.cart_items (user_id, variant_id, quantity) values ($1, $2, 1)",
      [USER_A, VARIANT],
    );

    const checkout = await database.query<{ result: { orderId: string } }>(
      "select public.avanty_create_checkout_order('checkout-key-0002') as result",
    );
    const orderId = checkout.rows[0]!.result.orderId;
    const own = await database.query<{ id: string }>(
      "select id from public.orders where id = $1",
      [orderId],
    );

    await expect(
      database.query("update public.orders set status = 'paid' where id = $1", [orderId]),
    ).rejects.toThrow(/permission denied/i);

    await resetRole();
    await assumeUser(USER_B);

    const hidden = await database.query<{ id: string }>(
      "select id from public.orders where id = $1",
      [orderId],
    );

    await resetRole();

    expect(own.rows).toHaveLength(1);
    expect(hidden.rows).toEqual([]);
  });

  it("accepts payment-state changes only via the service-role RPC and emits an outbox event", async () => {
    await assumeUser(USER_A);
    await database.query("insert into public.carts (user_id) values ($1)", [USER_A]);
    await database.query(
      "insert into public.cart_items (user_id, variant_id, quantity) values ($1, $2, 2)",
      [USER_A, VARIANT],
    );

    const checkout = await database.query<{ result: { orderId: string } }>(
      "select public.avanty_create_checkout_order('checkout-key-0003') as result",
    );
    const orderId = checkout.rows[0]!.result.orderId;

    await expect(
      database.query(
        "select public.avanty_record_mercado_pago_event('event-user', 'payment-user', $1, 'approved', 2500, 'BRL', '{}'::jsonb)",
        [orderId],
      ),
    ).rejects.toThrow(/permission denied/i);

    await resetRole();
    await assumeServiceRole();

    const processed = await database.query<{ result: string }>(
      "select public.avanty_record_mercado_pago_event('event-001', 'payment-001', $1, 'approved', 2500, 'BRL', '{}'::jsonb) as result",
      [orderId],
    );
    const duplicate = await database.query<{ result: string }>(
      "select public.avanty_record_mercado_pago_event('event-001', 'payment-001', $1, 'approved', 2500, 'BRL', '{}'::jsonb) as result",
      [orderId],
    );

    await resetRole();

    const order = await database.query<{ status: string; payment_id: string }>(
      "select status, payment_id from public.orders where id = $1",
      [orderId],
    );
    const queue = await database.query<{ job_type: string }>(
      "select job_type from public.outbox_jobs where payload->>'orderId' = $1",
      [orderId],
    );

    expect(processed.rows[0]?.result).toBe("paid");
    expect(duplicate.rows[0]?.result).toBe("duplicate");
    expect(order.rows[0]).toEqual({ status: "paid", payment_id: "payment-001" });
    expect(queue.rows).toEqual([{ job_type: "order.paid" }]);
  });

  it("keeps privacy requests and consent history scoped to their account", async () => {
    await assumeUser(USER_A);
    await database.query(
      "insert into public.privacy_consents (user_id, purpose, policy_version, granted) values ($1, 'analytics.optional', '2026-01', false)",
      [USER_A],
    );
    await database.query(
      "insert into public.privacy_requests (user_id, request_type) values ($1, 'export')",
      [USER_A],
    );

    const own = await database.query<{ request_type: string }>(
      "select request_type from public.privacy_requests",
    );

    await expect(
      database.query(
        "insert into public.privacy_requests (user_id, request_type) values ($1, 'deletion')",
        [USER_B],
      ),
    ).rejects.toThrow(/row-level security/i);

    await resetRole();
    await assumeUser(USER_B);

    const hidden = await database.query<{ request_type: string }>(
      "select request_type from public.privacy_requests",
    );

    await resetRole();

    expect(own.rows).toEqual([{ request_type: "export" }]);
    expect(hidden.rows).toEqual([]);
  });
});
