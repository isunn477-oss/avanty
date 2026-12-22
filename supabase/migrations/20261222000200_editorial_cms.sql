-- AVANTY editorial CMS baseline.
-- Every published record is public; drafts and previews require an owner/editor/admin.
-- Version rows are append-only snapshots.

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  name text not null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint categories_slug_unique unique (slug)
);

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  name text not null,
  created_at timestamptz not null default now(),
  constraint tags_slug_unique unique (slug)
);

create table public.content (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  title text not null,
  excerpt text not null default '',
  body text not null default '',
  status text not null default 'draft'
    check (status in ('draft', 'in_review', 'published', 'archived')),
  locale text not null default 'pt-BR',
  category_id uuid references public.categories(id) on delete set null,
  author_id uuid not null references public.profiles(id) on delete restrict,
  editor_id uuid references public.profiles(id) on delete set null,
  version integer not null default 1 check (version >= 1),
  meta_title text,
  meta_description text,
  canonical_url text,
  published_at timestamptz,
  scheduled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_slug_unique unique (slug),
  constraint content_published_timestamp_check
    check (status <> 'published' or published_at is not null)
);

create table public.content_versions (
  id uuid primary key default gen_random_uuid(),
  content_id uuid not null references public.content(id) on delete cascade,
  version integer not null check (version >= 1),
  title text not null,
  excerpt text not null,
  body text not null,
  status text not null
    check (status in ('draft', 'in_review', 'published', 'archived')),
  changed_by uuid not null references public.profiles(id) on delete restrict,
  change_note text,
  created_at timestamptz not null default now(),
  constraint content_versions_content_version_unique unique (content_id, version)
);

create table public.content_tags (
  content_id uuid not null references public.content(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (content_id, tag_id)
);

create index content_status_published_at_idx
  on public.content(status, published_at desc);
create index content_author_updated_at_idx
  on public.content(author_id, updated_at desc);
create index content_category_id_idx
  on public.content(category_id);
create index content_versions_created_at_idx
  on public.content_versions(content_id, created_at desc);
create index content_tags_tag_id_idx
  on public.content_tags(tag_id);

create or replace function public.set_cms_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger categories_set_updated_at
  before update on public.categories
  for each row execute procedure public.set_cms_updated_at();
create trigger content_set_updated_at
  before update on public.content
  for each row execute procedure public.set_cms_updated_at();

alter table public.categories enable row level security;
alter table public.categories force row level security;
alter table public.tags enable row level security;
alter table public.tags force row level security;
alter table public.content enable row level security;
alter table public.content force row level security;
alter table public.content_versions enable row level security;
alter table public.content_versions force row level security;
alter table public.content_tags enable row level security;
alter table public.content_tags force row level security;

grant select on public.categories, public.tags, public.content, public.content_tags
  to anon, authenticated;
grant insert, update on public.categories, public.tags to authenticated;
grant insert, select, update on public.content to authenticated;
grant select, insert on public.content_versions to authenticated;
grant select, insert, delete on public.content_tags to authenticated;

create policy "categories_public_read" on public.categories
  for select to anon, authenticated using (true);
create policy "categories_editors_write" on public.categories
  for all to authenticated
  using (public.has_permission('content.update'))
  with check (public.has_permission('content.update'));

create policy "tags_public_read" on public.tags
  for select to anon, authenticated using (true);
create policy "tags_editors_write" on public.tags
  for all to authenticated
  using (public.has_permission('content.update'))
  with check (public.has_permission('content.update'));

create policy "content_public_read_published" on public.content
  for select to anon, authenticated
  using (status = 'published' and published_at is not null and published_at <= now());

create policy "content_owner_editor_read" on public.content
  for select to authenticated
  using (author_id = auth.uid() or public.has_permission('content.update'));

create policy "content_author_create" on public.content
  for insert to authenticated
  with check (
    author_id = auth.uid()
    and public.has_permission('content.create')
    and status in ('draft', 'in_review')
  );

create policy "content_owner_editor_update" on public.content
  for update to authenticated
  using (
    author_id = auth.uid()
    or public.has_permission('content.update')
  )
  with check (
    (author_id = auth.uid() or public.has_permission('content.update'))
    and (
      status <> 'published'
      or public.has_permission('content.publish')
    )
    and (
      status <> 'archived'
      or public.has_permission('content.publish')
    )
  );

create policy "content_versions_read" on public.content_versions
  for select to authenticated
  using (
    changed_by = auth.uid()
    or public.has_permission('content.update')
    or exists (
      select 1 from public.content c
      where c.id = content_id
        and c.status = 'published'
        and c.published_at <= now()
    )
  );

create policy "content_versions_append" on public.content_versions
  for insert to authenticated
  with check (
    changed_by = auth.uid()
    and exists (
      select 1 from public.content c
      where c.id = content_id
        and (c.author_id = auth.uid() or public.has_permission('content.update'))
    )
  );

create policy "content_tags_public_read" on public.content_tags
  for select to anon, authenticated
  using (
    exists (
      select 1 from public.content c
      where c.id = content_id
        and c.status = 'published'
        and c.published_at <= now()
    )
  );

create policy "content_tags_editors_manage" on public.content_tags
  for all to authenticated
  using (
    exists (
      select 1 from public.content c
      where c.id = content_id
        and (c.author_id = auth.uid() or public.has_permission('content.update'))
    )
  )
  with check (
    exists (
      select 1 from public.content c
      where c.id = content_id
        and (c.author_id = auth.uid() or public.has_permission('content.update'))
    )
    and public.has_permission('content.update')
  );
