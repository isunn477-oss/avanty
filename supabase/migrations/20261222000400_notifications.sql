-- AVANTY in-app notifications with account isolation and editorial event delivery.

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  type varchar(64) not null,
  title varchar(160) not null,
  body text not null default '',
  href varchar(500),
  metadata jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint notifications_type_format check (type ~ '^[a-z][a-z0-9_]{1,63}$'),
  constraint notifications_title_length check (length(trim(title)) between 1 and 160),
  constraint notifications_body_length check (length(body) <= 4000),
  constraint notifications_href_internal check (href is null or (left(href, 1) = '/' and left(href, 2) <> '//'))
);

create index notifications_user_created_idx
  on public.notifications(user_id, created_at desc);
create index notifications_user_unread_idx
  on public.notifications(user_id, created_at desc)
  where read_at is null;

alter table public.notifications enable row level security;
alter table public.notifications force row level security;

revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

create policy "notifications_select_self"
  on public.notifications for select to authenticated
  using (auth.uid() = user_id);

create policy "notifications_update_self"
  on public.notifications for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- The recipient is immutable even if a future grant or policy is broadened.
create or replace function public.prevent_notification_recipient_change()
returns trigger
language plpgsql
set search_path = ''
as $immutable$
begin
  if new.user_id is distinct from old.user_id then
    raise exception 'notification recipient is immutable' using errcode = '42501';
  end if;
  return new;
end;
$immutable$;
revoke all on function public.prevent_notification_recipient_change() from public, anon, authenticated;

create trigger notifications_recipient_immutable
before update of user_id on public.notifications
for each row execute function public.prevent_notification_recipient_change();

-- The trigger runs with the migration-owned function role. Client roles cannot
-- insert notifications directly or choose another user's recipient.
create or replace function public.emit_editorial_notifications()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  reviewer record;
  status_changed boolean := true;
begin
  if tg_op = 'UPDATE' then
    status_changed := old.status is distinct from new.status;
  end if;

  if not status_changed then
    return new;
  end if;

  if new.status = 'review' then
    for reviewer in
      select distinct ur.user_id
      from public.user_roles ur
      join public.role_permissions rp on rp.role_id = ur.role_id
      join public.permissions p on p.id = rp.permission_id
      where p.key = 'content.review'
        and ur.user_id <> new.updated_by
    loop
      insert into public.notifications (
        user_id, type, title, body, href, metadata
      ) values (
        reviewer.user_id,
        'editorial_review_requested',
        'Conteúdo aguardando revisão',
        '“' || new.title || '” foi enviado para revisão.',
        '/admin/conteudo/?status=review',
        jsonb_build_object('contentId', new.id, 'slug', new.slug)
      );
    end loop;
  elsif new.status = 'published' then
    insert into public.notifications (
      user_id, type, title, body, href, metadata
    ) values (
      new.created_by,
      'editorial_published',
      'Conteúdo publicado',
      '“' || new.title || '” foi publicado.',
      '/biblioteca/',
      jsonb_build_object('contentId', new.id, 'slug', new.slug)
    );
  end if;

  return new;
end;
$$;

revoke all on function public.emit_editorial_notifications() from public, anon, authenticated;

create trigger editorial_notifications_after_status_change
after insert or update of status on public.editorial_content
for each row execute function public.emit_editorial_notifications();
