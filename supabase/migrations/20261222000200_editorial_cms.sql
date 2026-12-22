-- AVANTY editorial CMS: draft/review/publish, taxonomy, revision history and RLS.
-- Apply through the checksum-locked migration runner using the migration-only role.

insert into public.permissions (key, description) values
  ('content.review', 'Revisar conteúdo editorial antes da publicação.'),
  ('content.delete', 'Arquivar ou remover conteúdo editorial.')
on conflict (key) do nothing;

-- Editors can create and edit, but publication is an explicit reviewer/admin action.
delete from public.role_permissions
where role_id = (select id from public.roles where key = 'editor')
  and permission_id = (select id from public.permissions where key = 'content.publish');

insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key = 'admin'
  and p.key in ('content.review', 'content.publish', 'content.delete')
on conflict (role_id, permission_id) do nothing;

create table public.editorial_content (
  id uuid primary key default gen_random_uuid(),
  slug varchar(180) not null,
  content_type varchar(32) not null,
  locale varchar(12) not null default 'pt-BR',
  title text not null,
  summary text not null default '',
  body_markdown text not null default '',
  status varchar(16) not null default 'draft',
  created_by uuid not null references public.profiles(id) on delete restrict,
  updated_by uuid not null references public.profiles(id) on delete restrict,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint editorial_content_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint editorial_content_slug_unique unique (slug),
  constraint editorial_content_type_check check (
    content_type in ('essay', 'thinker', 'theory', 'concept', 'event', 'institution', 'document', 'relation')
  ),
  constraint editorial_content_locale_check check (locale ~ '^[a-z]{2}(-[A-Z]{2})?$'),
  constraint editorial_content_title_check check (length(trim(title)) between 1 and 240),
  constraint editorial_content_summary_check check (length(summary) <= 1200),
  constraint editorial_content_body_check check (length(body_markdown) <= 250000),
  constraint editorial_content_status_check check (status in ('draft', 'review', 'published', 'archived')),
  constraint editorial_content_published_at_check check (
    (status = 'published' and published_at is not null)
    or (status <> 'published' and published_at is null)
  )
);
create index editorial_content_status_published_idx
  on public.editorial_content(status, published_at desc);
create index editorial_content_type_locale_idx
  on public.editorial_content(content_type, locale);
create index editorial_content_created_by_idx
  on public.editorial_content(created_by);

create table public.editorial_content_versions (
  id uuid primary key default gen_random_uuid(),
  content_id uuid not null references public.editorial_content(id) on delete cascade,
  revision integer not null,
  title text not null,
  summary text not null,
  body_markdown text not null,
  status varchar(16) not null,
  changed_by uuid references public.profiles(id) on delete set null,
  change_note text not null default '',
  created_at timestamptz not null default now(),
  constraint editorial_content_versions_revision_unique unique (content_id, revision),
  constraint editorial_content_versions_status_check check (status in ('draft', 'review', 'published', 'archived'))
);
create index editorial_content_versions_content_created_idx
  on public.editorial_content_versions(content_id, created_at desc);

create table public.editorial_categories (
  id uuid primary key default gen_random_uuid(),
  slug varchar(120) not null,
  name text not null,
  description text not null default '',
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint editorial_categories_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint editorial_categories_slug_unique unique (slug),
  constraint editorial_categories_name_unique unique (name),
  constraint editorial_categories_name_check check (length(trim(name)) between 1 and 120)
);

create table public.editorial_tags (
  id uuid primary key default gen_random_uuid(),
  slug varchar(120) not null,
  name text not null,
  created_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now(),
  constraint editorial_tags_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint editorial_tags_slug_unique unique (slug),
  constraint editorial_tags_name_unique unique (name),
  constraint editorial_tags_name_check check (length(trim(name)) between 1 and 80)
);

create table public.editorial_content_categories (
  content_id uuid not null references public.editorial_content(id) on delete cascade,
  category_id uuid not null references public.editorial_categories(id) on delete cascade,
  constraint editorial_content_categories_pk primary key (content_id, category_id)
);
create index editorial_content_categories_category_idx
  on public.editorial_content_categories(category_id);

create table public.editorial_content_tags (
  content_id uuid not null references public.editorial_content(id) on delete cascade,
  tag_id uuid not null references public.editorial_tags(id) on delete cascade,
  constraint editorial_content_tags_pk primary key (content_id, tag_id)
);
create index editorial_content_tags_tag_idx
  on public.editorial_content_tags(tag_id);

alter table public.editorial_content enable row level security;
alter table public.editorial_content force row level security;
alter table public.editorial_content_versions enable row level security;
alter table public.editorial_content_versions force row level security;
alter table public.editorial_categories enable row level security;
alter table public.editorial_categories force row level security;
alter table public.editorial_tags enable row level security;
alter table public.editorial_tags force row level security;
alter table public.editorial_content_categories enable row level security;
alter table public.editorial_content_categories force row level security;
alter table public.editorial_content_tags enable row level security;
alter table public.editorial_content_tags force row level security;

grant select on public.editorial_content to anon, authenticated;
grant insert, update on public.editorial_content to authenticated;
grant select on public.editorial_content_versions to anon, authenticated;
grant select, insert, delete on public.editorial_categories, public.editorial_tags to authenticated;
revoke update on public.editorial_categories, public.editorial_tags from authenticated;
grant update (slug, name, description) on public.editorial_categories to authenticated;
grant update (slug, name) on public.editorial_tags to authenticated;
grant select, insert, update, delete on public.editorial_content_categories, public.editorial_content_tags to authenticated;
grant select on public.editorial_categories, public.editorial_tags to anon;

create policy "editorial_content_public_select"
  on public.editorial_content for select to anon
  using (status = 'published');
create policy "editorial_content_authenticated_select"
  on public.editorial_content for select to authenticated
  using (status = 'published' or public.has_permission('content.update') or public.has_permission('content.create'));

create policy "editorial_content_create_draft"
  on public.editorial_content for insert to authenticated
  with check (
    public.has_permission('content.create')
    and created_by = auth.uid()
    and updated_by = auth.uid()
    and status in ('draft', 'review')
  );

create policy "editorial_content_update_workflow"
  on public.editorial_content for update to authenticated
  using (public.has_permission('content.update'))
  with check (
    updated_by = auth.uid()
    and (
      (status in ('draft', 'review') and public.has_permission('content.update'))
      or (status = 'published' and public.has_permission('content.publish'))
      or (status = 'archived' and public.has_permission('content.delete'))
    )
  );

create policy "editorial_versions_public_select"
  on public.editorial_content_versions for select to anon
  using (
    status = 'published'
    and exists (
      select 1 from public.editorial_content c
      where c.id = content_id and c.status = 'published'
    )
  );
create policy "editorial_versions_authenticated_select"
  on public.editorial_content_versions for select to authenticated
  using (
    exists (
      select 1 from public.editorial_content c
      where c.id = content_id
        and (c.status = 'published' or public.has_permission('content.update') or public.has_permission('content.create'))
    )
  );

create policy "editorial_categories_public_select"
  on public.editorial_categories for select to anon, authenticated using (true);
create policy "editorial_categories_editor_insert"
  on public.editorial_categories for insert to authenticated
  with check (public.has_permission('content.create') and created_by = auth.uid());
create policy "editorial_categories_editor_update"
  on public.editorial_categories for update to authenticated
  using (public.has_permission('content.update'))
  with check (public.has_permission('content.update'));
create policy "editorial_categories_editor_delete"
  on public.editorial_categories for delete to authenticated
  using (public.has_permission('content.delete'));

create policy "editorial_tags_public_select"
  on public.editorial_tags for select to anon, authenticated using (true);
create policy "editorial_tags_editor_insert"
  on public.editorial_tags for insert to authenticated
  with check (public.has_permission('content.create') and created_by = auth.uid());
create policy "editorial_tags_editor_update"
  on public.editorial_tags for update to authenticated
  using (public.has_permission('content.update'))
  with check (public.has_permission('content.update'));
create policy "editorial_tags_editor_delete"
  on public.editorial_tags for delete to authenticated
  using (public.has_permission('content.delete'));

create policy "editorial_content_categories_public_select"
  on public.editorial_content_categories for select to anon
  using (
    exists (
      select 1 from public.editorial_content c
      where c.id = content_id and c.status = 'published'
    )
  );
create policy "editorial_content_categories_authenticated_select"
  on public.editorial_content_categories for select to authenticated
  using (
    exists (
      select 1 from public.editorial_content c
      where c.id = content_id
        and (c.status = 'published' or public.has_permission('content.update') or public.has_permission('content.create'))
    )
  );
create policy "editorial_content_categories_editor_manage"
  on public.editorial_content_categories for all to authenticated
  using (public.has_permission('content.update'))
  with check (public.has_permission('content.update'));

create policy "editorial_content_tags_public_select"
  on public.editorial_content_tags for select to anon
  using (
    exists (
      select 1 from public.editorial_content c
      where c.id = content_id and c.status = 'published'
    )
  );
create policy "editorial_content_tags_authenticated_select"
  on public.editorial_content_tags for select to authenticated
  using (
    exists (
      select 1 from public.editorial_content c
      where c.id = content_id
        and (c.status = 'published' or public.has_permission('content.update') or public.has_permission('content.create'))
    )
  );
create policy "editorial_content_tags_editor_manage"
  on public.editorial_content_tags for all to authenticated
  using (public.has_permission('content.update'))
  with check (public.has_permission('content.update'));

create or replace function public.editorial_content_guard_transition()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'published' and old.status <> 'published'
    and not public.has_permission('content.publish') then
    raise exception 'AVANTY publish permission required';
  end if;

  if old.status = 'published' and new.status <> 'published'
    and not public.has_permission('content.publish')
    and not public.has_permission('content.delete') then
    raise exception 'AVANTY unpublish permission required';
  end if;

  if new.status = 'archived' and not public.has_permission('content.delete') then
    raise exception 'AVANTY archive permission required';
  end if;

  new.id = old.id;
  new.created_by = old.created_by;
  new.created_at = old.created_at;
  new.updated_at = now();
  new.updated_by = auth.uid();

  if new.status = 'published' then
    new.published_at = coalesce(old.published_at, now());
  else
    new.published_at = null;
  end if;
  return new;
end;
$$;

create trigger editorial_content_guard_transition
  before update on public.editorial_content
  for each row execute procedure public.editorial_content_guard_transition();

create or replace function public.editorial_content_snapshot()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  next_revision integer;
begin
  if tg_op = 'INSERT' then
    next_revision := 1;
  else
    select coalesce(max(revision), 0) + 1 into next_revision
    from public.editorial_content_versions
    where content_id = new.id;
  end if;

  insert into public.editorial_content_versions (
    content_id, revision, title, summary, body_markdown, status, changed_by, change_note
  ) values (
    new.id, next_revision, new.title, new.summary, new.body_markdown, new.status, auth.uid(),
    coalesce(nullif(current_setting('avanty.editorial_change_note', true), ''), case when tg_op = 'INSERT' then 'Initial draft' else 'Editorial update' end)
  );
  return new;
end;
$$;

create trigger editorial_content_snapshot_insert
  after insert on public.editorial_content
  for each row execute procedure public.editorial_content_snapshot();
create trigger editorial_content_snapshot_update
  after update on public.editorial_content
  for each row execute procedure public.editorial_content_snapshot();
