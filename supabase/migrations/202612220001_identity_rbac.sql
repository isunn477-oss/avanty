-- AVANTY identity, profile and RBAC baseline.
-- Execute using the migration-only PostgreSQL owner connection.
-- The runtime connection is separate and assumes the authenticated role per request.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.roles (
  id uuid primary key default gen_random_uuid(),
  key varchar(32) not null,
  display_name text not null,
  description text,
  is_system boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index roles_key_unique on public.roles(key);

create table public.permissions (
  id uuid primary key default gen_random_uuid(),
  key varchar(80) not null,
  description text not null,
  created_at timestamptz not null default now()
);
create unique index permissions_key_unique on public.permissions(key);

create table public.role_permissions (
  role_id uuid not null references public.roles(id) on delete cascade,
  permission_id uuid not null references public.permissions(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint role_permissions_role_id_permission_id_pk primary key (role_id, permission_id)
);
create index role_permissions_permission_id_idx
  on public.role_permissions(permission_id);

create table public.user_roles (
  user_id uuid not null references public.profiles(id) on delete cascade,
  role_id uuid not null references public.roles(id) on delete restrict,
  granted_by uuid references public.profiles(id) on delete set null,
  granted_at timestamptz not null default now(),
  constraint user_roles_user_id_role_id_pk primary key (user_id, role_id)
);
create index user_roles_role_id_idx on public.user_roles(role_id);

insert into public.roles (key, display_name, description) values
  ('reader', 'Leitor', 'Acesso de leitura ao conteúdo público e ao próprio perfil.'),
  ('member', 'Membro', 'Acesso a recursos de conta e conteúdos destinados a membros.'),
  ('editor', 'Editor', 'Criação, revisão e publicação de conteúdo editorial.'),
  ('admin', 'Administrador', 'Gestão administrativa e operacional da plataforma.');

insert into public.permissions (key, description) values
  ('content.read', 'Consultar conteúdo publicado.'),
  ('content.create', 'Criar rascunhos editoriais.'),
  ('content.update', 'Editar conteúdo editorial.'),
  ('content.publish', 'Publicar conteúdo aprovado.'),
  ('profile.read', 'Consultar o próprio perfil.'),
  ('profile.update', 'Atualizar campos permitidos do próprio perfil.'),
  ('account.member', 'Acessar recursos reservados a membros.'),
  ('users.read', 'Consultar usuários no painel administrativo.'),
  ('users.manage', 'Gerir contas e atribuições de acesso.'),
  ('orders.read', 'Consultar pedidos no painel administrativo.'),
  ('orders.manage', 'Gerir pedidos e reembolsos.'),
  ('audit.read', 'Consultar eventos de auditoria.'),
  ('system.manage', 'Gerir configurações administrativas.');

-- Reader
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key = 'reader'
  and p.key in ('content.read', 'profile.read', 'profile.update');

-- Member
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key = 'member'
  and p.key in ('content.read', 'profile.read', 'profile.update', 'account.member');

-- Editor
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key = 'editor'
  and p.key in (
    'content.read', 'content.create', 'content.update', 'content.publish',
    'profile.read', 'profile.update'
  );

-- Administrator
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key = 'admin';

alter table public.profiles enable row level security;
alter table public.profiles force row level security;
alter table public.roles enable row level security;
alter table public.roles force row level security;
alter table public.permissions enable row level security;
alter table public.permissions force row level security;
alter table public.role_permissions enable row level security;
alter table public.role_permissions force row level security;
alter table public.user_roles enable row level security;
alter table public.user_roles force row level security;

revoke all on public.profiles from anon, authenticated;
grant select, insert on public.profiles to authenticated;
grant update (display_name, avatar_url) on public.profiles to authenticated;

revoke all on public.roles, public.permissions, public.role_permissions, public.user_roles
  from anon, authenticated;
grant select on public.roles, public.permissions, public.role_permissions, public.user_roles
  to authenticated;
grant insert, update, delete on public.user_roles to service_role;

create policy "profile_select_self" on public.profiles
  for select to authenticated using (auth.uid() = id);
create policy "profile_insert_self" on public.profiles
  for insert to authenticated with check (auth.uid() = id);
create policy "profile_update_self" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

create policy "roles_select_authenticated" on public.roles
  for select to authenticated using (true);
create policy "permissions_select_authenticated" on public.permissions
  for select to authenticated using (true);
create policy "role_permissions_select_authenticated" on public.role_permissions
  for select to authenticated using (true);
create policy "user_roles_select_self" on public.user_roles
  for select to authenticated using (auth.uid() = user_id);

create or replace function public.has_permission(requested_permission text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.role_permissions rp on rp.role_id = ur.role_id
    join public.permissions p on p.id = rp.permission_id
    where ur.user_id = auth.uid()
      and p.key = requested_permission
  );
$$;

revoke all on function public.has_permission(text) from public, anon;
grant execute on function public.has_permission(text) to authenticated;

create or replace function public.set_profile_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute procedure public.set_profile_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  reader_role_id uuid;
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', ''))
  on conflict (id) do nothing;

  select id into reader_role_id
  from public.roles
  where key = 'reader';

  if reader_role_id is null then
    raise exception 'AVANTY reader role seed is missing';
  end if;

  insert into public.user_roles (user_id, role_id)
  values (new.id, reader_role_id)
  on conflict (user_id, role_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
