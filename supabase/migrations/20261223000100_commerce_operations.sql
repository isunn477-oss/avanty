-- AVANTY commerce, payment confirmation, privacy and operational ledger.
-- Server-side checkout is the only route that creates orders. Payment state changes
-- are restricted to the signed Mercado Pago webhook through service-role RPC.

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug varchar(160) not null unique,
  name varchar(200) not null,
  description text not null default '',
  active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint products_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint products_name_length check (length(trim(name)) between 1 and 200)
);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete restrict,
  sku varchar(80) not null unique,
  name varchar(120) not null,
  price_minor bigint not null,
  currency varchar(3) not null default 'BRL',
  inventory integer not null default 0,
  active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint product_variants_price_nonnegative check (price_minor between 0 and 9007199254740991),
  constraint product_variants_currency_format check (currency = 'BRL'),
  constraint product_variants_inventory_nonnegative check (inventory >= 0),
  constraint product_variants_name_length check (length(trim(name)) between 1 and 120)
);
create index product_variants_product_active_idx
  on public.product_variants(product_id, active);

create table public.carts (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.cart_items (
  user_id uuid not null references public.carts(user_id) on delete cascade,
  variant_id uuid not null references public.product_variants(id) on delete restrict,
  quantity integer not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cart_items_pk primary key (user_id, variant_id),
  constraint cart_items_quantity_check check (quantity between 1 and 20)
);
create index cart_items_variant_idx on public.cart_items(variant_id);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete restrict,
  status varchar(24) not null default 'pending_payment',
  total_minor bigint not null,
  currency varchar(3) not null,
  idempotency_key varchar(128) not null,
  mp_preference_id varchar(120),
  checkout_url text,
  payment_id varchar(120),
  inventory_reserved boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint orders_status_check check (status in ('pending_payment', 'paid', 'payment_failed', 'cancelled', 'refunded')),
  constraint orders_total_positive check (total_minor between 1 and 9007199254740991),
  constraint orders_currency_format check (currency = 'BRL'),
  constraint orders_idempotency_unique unique (user_id, idempotency_key),
  constraint orders_preference_unique unique (mp_preference_id),
  constraint orders_payment_unique unique (payment_id)
);
create index orders_user_created_idx on public.orders(user_id, created_at desc);
create index orders_status_created_idx on public.orders(status, created_at);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete restrict,
  variant_id uuid not null references public.product_variants(id) on delete restrict,
  product_name varchar(200) not null,
  variant_name varchar(120) not null,
  sku varchar(80) not null,
  quantity integer not null,
  unit_price_minor bigint not null,
  currency varchar(3) not null,
  constraint order_items_quantity_check check (quantity between 1 and 20),
  constraint order_items_price_nonnegative check (unit_price_minor >= 0)
);
create index order_items_order_idx on public.order_items(order_id);

create table public.payment_events (
  event_key varchar(220) primary key,
  payment_id varchar(120) not null,
  order_id uuid references public.orders(id) on delete set null,
  provider_status varchar(40) not null,
  amount_minor bigint not null,
  currency varchar(3) not null,
  payload jsonb not null default '{}'::jsonb,
  processing_result varchar(40) not null default 'received',
  received_at timestamptz not null default now(),
  processed_at timestamptz
);
create index payment_events_order_received_idx on public.payment_events(order_id, received_at desc);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references public.profiles(id) on delete set null,
  action varchar(100) not null,
  target_type varchar(80) not null,
  target_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs(created_at desc);
create index audit_logs_actor_created_idx on public.audit_logs(actor_user_id, created_at desc);

create table public.privacy_consents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  purpose varchar(80) not null,
  policy_version varchar(40) not null,
  granted boolean not null,
  recorded_at timestamptz not null default now(),
  constraint privacy_consents_purpose_check check (purpose ~ '^[a-z][a-z0-9_.-]{1,79}$'),
  constraint privacy_consents_policy_check check (length(trim(policy_version)) between 1 and 40)
);
create index privacy_consents_user_recorded_idx on public.privacy_consents(user_id, recorded_at desc);

create table public.privacy_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  request_type varchar(16) not null,
  status varchar(16) not null default 'pending',
  requested_at timestamptz not null default now(),
  processed_at timestamptz,
  resolution_note text,
  constraint privacy_requests_type_check check (request_type in ('export', 'deletion')),
  constraint privacy_requests_status_check check (status in ('pending', 'processing', 'completed', 'rejected'))
);
create unique index privacy_requests_one_pending_idx
  on public.privacy_requests(user_id, request_type)
  where status in ('pending', 'processing');

create table public.outbox_jobs (
  id uuid primary key default gen_random_uuid(),
  job_type varchar(80) not null,
  payload jsonb not null default '{}'::jsonb,
  status varchar(16) not null default 'pending',
  attempts integer not null default 0,
  available_at timestamptz not null default now(),
  locked_at timestamptz,
  completed_at timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  constraint outbox_jobs_status_check check (status in ('pending', 'processing', 'completed', 'failed')),
  constraint outbox_jobs_attempts_check check (attempts between 0 and 100)
);
create index outbox_jobs_due_idx on public.outbox_jobs(available_at, created_at) where status = 'pending';

alter table public.products enable row level security;
alter table public.products force row level security;
alter table public.product_variants enable row level security;
alter table public.product_variants force row level security;
alter table public.carts enable row level security;
alter table public.carts force row level security;
alter table public.cart_items enable row level security;
alter table public.cart_items force row level security;
alter table public.orders enable row level security;
alter table public.orders force row level security;
alter table public.order_items enable row level security;
alter table public.order_items force row level security;
alter table public.payment_events enable row level security;
alter table public.payment_events force row level security;
alter table public.audit_logs enable row level security;
alter table public.audit_logs force row level security;
alter table public.privacy_consents enable row level security;
alter table public.privacy_consents force row level security;
alter table public.privacy_requests enable row level security;
alter table public.privacy_requests force row level security;
alter table public.outbox_jobs enable row level security;
alter table public.outbox_jobs force row level security;

grant usage on schema public to anon, authenticated, service_role;
grant select on public.products, public.product_variants to anon, authenticated;
grant insert, update, delete on public.products, public.product_variants to authenticated;
grant select, insert, update, delete on public.carts, public.cart_items to authenticated;
grant select on public.orders, public.order_items to authenticated;
grant select, insert on public.privacy_consents to authenticated;
grant select, insert on public.privacy_requests to authenticated;
grant select on public.audit_logs to authenticated;
grant select, insert, update, delete on public.payment_events, public.outbox_jobs to service_role;
grant select, insert, update, delete on public.audit_logs to service_role;

create policy products_public_active_select
  on public.products for select to anon using (active);
create policy products_authenticated_select
  on public.products for select to authenticated
  using (active or public.has_permission('system.manage'));
create policy products_admin_insert
  on public.products for insert to authenticated
  with check (public.has_permission('system.manage'));
create policy products_admin_update
  on public.products for update to authenticated
  using (public.has_permission('system.manage'))
  with check (public.has_permission('system.manage'));
create policy products_admin_delete
  on public.products for delete to authenticated
  using (public.has_permission('system.manage'));

create policy variants_public_active_select
  on public.product_variants for select to anon
  using (active and exists (
    select 1 from public.products p where p.id = product_id and p.active
  ));
create policy variants_authenticated_select
  on public.product_variants for select to authenticated
  using (
    (active and exists (select 1 from public.products p where p.id = product_id and p.active))
    or public.has_permission('system.manage')
  );
create policy variants_admin_insert
  on public.product_variants for insert to authenticated
  with check (public.has_permission('system.manage'));
create policy variants_admin_update
  on public.product_variants for update to authenticated
  using (public.has_permission('system.manage'))
  with check (public.has_permission('system.manage'));
create policy variants_admin_delete
  on public.product_variants for delete to authenticated
  using (public.has_permission('system.manage'));

create policy carts_owner_all on public.carts for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy cart_items_owner_all on public.cart_items for all to authenticated
  using (auth.uid() = user_id) with check (
    auth.uid() = user_id
    and exists (select 1 from public.carts c where c.user_id = public.cart_items.user_id)
  );

create policy orders_owner_or_admin_select on public.orders for select to authenticated
  using (auth.uid() = user_id or public.has_permission('orders.read'));
create policy order_items_owner_or_admin_select on public.order_items for select to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and (o.user_id = auth.uid() or public.has_permission('orders.read'))
    )
  );

create policy payment_events_service_role_all on public.payment_events for all to service_role
  using (true) with check (true);
create policy audit_logs_admin_select on public.audit_logs for select to authenticated
  using (public.has_permission('audit.read'));
create policy audit_logs_service_role_all on public.audit_logs for all to service_role
  using (true) with check (true);

create policy privacy_consents_owner_select on public.privacy_consents for select to authenticated
  using (auth.uid() = user_id);
create policy privacy_consents_owner_insert on public.privacy_consents for insert to authenticated
  with check (auth.uid() = user_id);
create policy privacy_requests_owner_select on public.privacy_requests for select to authenticated
  using (auth.uid() = user_id);
create policy privacy_requests_owner_insert on public.privacy_requests for insert to authenticated
  with check (auth.uid() = user_id);
create policy outbox_jobs_service_role_all on public.outbox_jobs for all to service_role
  using (true) with check (true);

create or replace function public.avanty_create_checkout_order(p_idempotency_key text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_existing_id uuid;
  v_order_id uuid := gen_random_uuid();
  v_item_count integer;
  v_valid_count integer;
  v_currency_count integer;
  v_currency varchar(3);
  v_total bigint;
  v_line record;
  v_items jsonb;
begin
  if v_user_id is null then
    raise exception 'AVANTY authenticated user required' using errcode = '42501';
  end if;
  if p_idempotency_key is null or length(p_idempotency_key) < 8 or length(p_idempotency_key) > 128
     or p_idempotency_key !~ '^[A-Za-z0-9._:-]+$' then
    raise exception 'AVANTY invalid idempotency key' using errcode = '22023';
  end if;

  -- Serialize checkout attempts for the same account before the idempotency lookup.
  perform 1 from public.carts c where c.user_id = v_user_id for update;

  select o.id into v_existing_id
  from public.orders o
  where o.user_id = v_user_id and o.idempotency_key = p_idempotency_key;

  if v_existing_id is not null then
    select jsonb_agg(jsonb_build_object(
      'variantId', oi.variant_id,
      'name', oi.product_name || ' — ' || oi.variant_name,
      'sku', oi.sku,
      'quantity', oi.quantity,
      'unitPriceMinor', oi.unit_price_minor
    ) order by oi.sku)
    into v_items from public.order_items oi where oi.order_id = v_existing_id;

    return (
      select jsonb_build_object(
        'orderId', o.id,
        'totalMinor', o.total_minor,
        'currency', o.currency,
        'status', o.status,
        'preferenceId', o.mp_preference_id,
        'checkoutUrl', o.checkout_url,
        'items', coalesce(v_items, '[]'::jsonb)
      )
      from public.orders o where o.id = v_existing_id
    );
  end if;

  perform 1 from public.cart_items ci where ci.user_id = v_user_id for update;
  select count(*) into v_item_count from public.cart_items ci where ci.user_id = v_user_id;
  if v_item_count = 0 then
    raise exception 'AVANTY cart is empty' using errcode = '22023';
  end if;

  select count(distinct pv.currency), min(pv.currency),
         sum(pv.price_minor * ci.quantity)
    into v_currency_count, v_currency, v_total
  from public.cart_items ci
  join public.product_variants pv on pv.id = ci.variant_id
  join public.products p on p.id = pv.product_id
  where ci.user_id = v_user_id and pv.active and p.active;

  select count(*) into v_valid_count
  from public.cart_items ci
  join public.product_variants pv on pv.id = ci.variant_id
  join public.products p on p.id = pv.product_id
  where ci.user_id = v_user_id and pv.active and p.active;

  if v_valid_count <> v_item_count then
    raise exception 'AVANTY cart contains unavailable products' using errcode = '22023';
  end if;
  if v_currency_count <> 1 or v_currency is null then
    raise exception 'AVANTY cart must use one currency' using errcode = '22023';
  end if;
  if v_total is null or v_total <= 0 or v_total > 9007199254740991 then
    raise exception 'AVANTY checkout total must be positive' using errcode = '22023';
  end if;

  for v_line in
    select pv.id, pv.inventory, ci.quantity
    from public.cart_items ci
    join public.product_variants pv on pv.id = ci.variant_id
    where ci.user_id = v_user_id
    order by pv.id
    for update of pv
  loop
    if v_line.inventory < v_line.quantity then
      raise exception 'AVANTY insufficient inventory' using errcode = '23514';
    end if;
    update public.product_variants
      set inventory = inventory - v_line.quantity, updated_at = now()
      where id = v_line.id and inventory >= v_line.quantity;
    if not found then
      raise exception 'AVANTY inventory changed during checkout' using errcode = '23514';
    end if;
  end loop;

  insert into public.orders (
    id, user_id, status, total_minor, currency, idempotency_key, inventory_reserved
  ) values (
    v_order_id, v_user_id, 'pending_payment', v_total, v_currency, p_idempotency_key, true
  );

  insert into public.order_items (
    order_id, variant_id, product_name, variant_name, sku, quantity, unit_price_minor, currency
  )
  select v_order_id, pv.id, p.name, pv.name, pv.sku, ci.quantity, pv.price_minor, pv.currency
  from public.cart_items ci
  join public.product_variants pv on pv.id = ci.variant_id
  join public.products p on p.id = pv.product_id
  where ci.user_id = v_user_id;

  delete from public.cart_items where user_id = v_user_id;

  insert into public.audit_logs (actor_user_id, action, target_type, target_id, metadata)
  values (
    v_user_id, 'checkout.created', 'order', v_order_id::text,
    jsonb_build_object('totalMinor', v_total, 'currency', v_currency)
  );

  select jsonb_agg(jsonb_build_object(
    'variantId', oi.variant_id,
    'name', oi.product_name || ' — ' || oi.variant_name,
    'sku', oi.sku,
    'quantity', oi.quantity,
    'unitPriceMinor', oi.unit_price_minor
  ) order by oi.sku)
  into v_items from public.order_items oi where oi.order_id = v_order_id;

  return jsonb_build_object(
    'orderId', v_order_id,
    'totalMinor', v_total,
    'currency', v_currency,
    'status', 'pending_payment',
    'preferenceId', null,
    'checkoutUrl', null,
    'items', coalesce(v_items, '[]'::jsonb)
  );
end;
$$;
revoke all on function public.avanty_create_checkout_order(text) from public, anon;
grant execute on function public.avanty_create_checkout_order(text) to authenticated;

create or replace function public.avanty_attach_checkout_preference(
  p_order_id uuid,
  p_preference_id text,
  p_checkout_url text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role' then
    raise exception 'AVANTY service role required' using errcode = '42501';
  end if;
  if p_preference_id is null or length(p_preference_id) not between 1 and 120 then
    raise exception 'AVANTY invalid preference id' using errcode = '22023';
  end if;
  if p_checkout_url is null or not (
    p_checkout_url like 'https://www.mercadopago.com.br/%'
    or p_checkout_url like 'https://sandbox.mercadopago.com.br/%'
    or p_checkout_url like 'https://www.mercadopago.com/%'
    or p_checkout_url like 'https://sandbox.mercadopago.com/%'
  ) then
    raise exception 'AVANTY invalid Mercado Pago checkout URL' using errcode = '22023';
  end if;

  update public.orders
    set mp_preference_id = p_preference_id,
        checkout_url = p_checkout_url,
        updated_at = now()
    where id = p_order_id and status = 'pending_payment';
  if not found then
    raise exception 'AVANTY pending order not found' using errcode = 'P0002';
  end if;
  return true;
end;
$$;
revoke all on function public.avanty_attach_checkout_preference(uuid, text, text) from public, anon, authenticated;
grant execute on function public.avanty_attach_checkout_preference(uuid, text, text) to service_role;

create or replace function public.avanty_record_mercado_pago_event(
  p_event_key text,
  p_payment_id text,
  p_order_id uuid,
  p_payment_status text,
  p_amount_minor bigint,
  p_currency text,
  p_payload jsonb
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
  v_inserted integer;
  v_result text := 'pending';
begin
  if coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role' then
    raise exception 'AVANTY service role required' using errcode = '42501';
  end if;
  if p_event_key is null or length(p_event_key) not between 1 and 220
     or p_payment_id is null or length(p_payment_id) not between 1 and 120
     or p_payment_status is null or length(p_payment_status) not between 1 and 40
     or p_amount_minor is null or p_amount_minor < 0 or p_currency is null
     or p_currency !~ '^[A-Z]{3}
    raise exception 'AVANTY invalid payment event' using errcode = '22023';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    insert into public.payment_events (
      event_key, payment_id, order_id, provider_status, amount_minor, currency, payload, processing_result, processed_at
    ) values (
      p_event_key, p_payment_id, null, p_payment_status, p_amount_minor, p_currency,
      coalesce(p_payload, '{}'::jsonb), 'unknown_order', now()
    ) on conflict (event_key) do nothing;
    return 'unknown_order';
  end if;

  insert into public.payment_events (
    event_key, payment_id, order_id, provider_status, amount_minor, currency, payload
  ) values (
    p_event_key, p_payment_id, p_order_id, p_payment_status, p_amount_minor, p_currency,
    coalesce(p_payload, '{}'::jsonb)
  ) on conflict (event_key) do nothing;
  get diagnostics v_inserted = row_count;
  if v_inserted = 0 then
    return 'duplicate';
  end if;

  if p_amount_minor <> v_order.total_minor or p_currency <> v_order.currency then
    v_result := 'amount_mismatch';
  elsif p_payment_status = 'approved' then
    if v_order.status = 'pending_payment' then
      update public.orders
        set status = 'paid', payment_id = p_payment_id,
            inventory_reserved = false, updated_at = now()
        where id = p_order_id;
      insert into public.audit_logs (actor_user_id, action, target_type, target_id, metadata)
      values (v_order.user_id, 'payment.approved', 'order', p_order_id::text,
              jsonb_build_object('paymentId', p_payment_id, 'amountMinor', p_amount_minor));
      insert into public.outbox_jobs (job_type, payload)
      values ('order.paid', jsonb_build_object('orderId', p_order_id, 'userId', v_order.user_id));
      v_result := 'paid';
    else
      v_result := v_order.status;
    end if;
  elsif p_payment_status in ('rejected', 'cancelled') then
    if v_order.status = 'pending_payment' and v_order.inventory_reserved then
      update public.product_variants pv
        set inventory = pv.inventory + oi.quantity, updated_at = now()
      from public.order_items oi
      where oi.order_id = p_order_id and oi.variant_id = pv.id;
      update public.orders
        set status = case when p_payment_status = 'cancelled' then 'cancelled' else 'payment_failed' end,
            inventory_reserved = false, updated_at = now()
        where id = p_order_id;
      v_result := case when p_payment_status = 'cancelled' then 'cancelled' else 'payment_failed' end;
    else
      v_result := v_order.status;
    end if;
  elsif p_payment_status = 'refunded' and v_order.status = 'paid' then
    update public.orders set status = 'refunded', updated_at = now() where id = p_order_id;
    v_result := 'refunded';
  end if;

  update public.payment_events
    set processing_result = v_result, processed_at = now()
    where event_key = p_event_key;
  return v_result;
end;
$$;
revoke all on function public.avanty_record_mercado_pago_event(text, text, uuid, text, bigint, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.avanty_record_mercado_pago_event(text, text, uuid, text, bigint, text, jsonb)
  to service_role;
 then
    raise exception 'AVANTY invalid payment event' using errcode = '22023';
  end if;

  select * into v_order from public.orders where id = p_order_id for update;
  if not found then
    insert into public.payment_events (
      event_key, payment_id, order_id, provider_status, amount_minor, currency, payload, processing_result, processed_at
    ) values (
      p_event_key, p_payment_id, null, p_payment_status, p_amount_minor, p_currency,
      coalesce(p_payload, '{}'::jsonb), 'unknown_order', now()
    ) on conflict (event_key) do nothing;
    return 'unknown_order';
  end if;

  insert into public.payment_events (
    event_key, payment_id, order_id, provider_status, amount_minor, currency, payload
  ) values (
    p_event_key, p_payment_id, p_order_id, p_payment_status, p_amount_minor, p_currency,
    coalesce(p_payload, '{}'::jsonb)
  ) on conflict (event_key) do nothing;
  get diagnostics v_inserted = row_count;
  if v_inserted = 0 then
    return 'duplicate';
  end if;

  if p_amount_minor <> v_order.total_minor or p_currency <> v_order.currency then
    v_result := 'amount_mismatch';
  elsif p_payment_status = 'approved' then
    if v_order.status = 'pending_payment' then
      update public.orders
        set status = 'paid', payment_id = p_payment_id,
            inventory_reserved = false, updated_at = now()
        where id = p_order_id;
      insert into public.audit_logs (actor_user_id, action, target_type, target_id, metadata)
      values (v_order.user_id, 'payment.approved', 'order', p_order_id::text,
              jsonb_build_object('paymentId', p_payment_id, 'amountMinor', p_amount_minor));
      insert into public.outbox_jobs (job_type, payload)
      values ('order.paid', jsonb_build_object('orderId', p_order_id, 'userId', v_order.user_id));
      v_result := 'paid';
    else
      v_result := v_order.status;
    end if;
  elsif p_payment_status in ('rejected', 'cancelled') then
    if v_order.status = 'pending_payment' and v_order.inventory_reserved then
      update public.product_variants pv
        set inventory = pv.inventory + oi.quantity, updated_at = now()
      from public.order_items oi
      where oi.order_id = p_order_id and oi.variant_id = pv.id;
      update public.orders
        set status = case when p_payment_status = 'cancelled' then 'cancelled' else 'payment_failed' end,
            inventory_reserved = false, updated_at = now()
        where id = p_order_id;
      v_result := case when p_payment_status = 'cancelled' then 'cancelled' else 'payment_failed' end;
    else
      v_result := v_order.status;
    end if;
  elsif p_payment_status = 'refunded' and v_order.status = 'paid' then
    update public.orders set status = 'refunded', updated_at = now() where id = p_order_id;
    v_result := 'refunded';
  end if;

  update public.payment_events
    set processing_result = v_result, processed_at = now()
    where event_key = p_event_key;
  return v_result;
end;
$$;
revoke all on function public.avanty_record_mercado_pago_event(text, text, uuid, text, bigint, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.avanty_record_mercado_pago_event(text, text, uuid, text, bigint, text, jsonb)
  to service_role;
