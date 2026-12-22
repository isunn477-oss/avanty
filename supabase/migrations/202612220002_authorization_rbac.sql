-- AVANTY RBAC baseline.
-- Role changes are server-controlled. Authenticated clients can read their own assignments only.

create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  key varchar(32) not null unique,
  display_name text not null,
  description text,
  is_system boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.permissions (
  id uuid primary key default gen_random_uuid(),
  key varchar(80) not null unique,
  description text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.role_permissions (
  role_id uuid not null references public.roles(id) on delete cascade,
  permission_id uuid not null references public.permissions(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (role_id, permission_id)
);

create table if not exists public.user_roles (
  user_id uuid not null references public.profiles(id) on delete cascade,
  role_id uuid not null references public.roles(id) on delete restrict,
  granted_by uuid references public.profiles(id) on delete set null,
  granted_at timestamptz not null default now(),
  primary key (user_id, role_id)
);

create index if not exists role_permissions_permission_id_idx
  on public.role_permissions(permission_id);
create index if not exists user_roles_role_id_idx
  on public.user_roles(role_id);

insert into public.roles (key, display_name, description) values
  ('reader', 'Leitor', 'Acesso de leitura ao conteúdo público e ao próprio perfil.'),
  ('member', 'Membro', 'Acesso a recursos de conta e conteúdos destinados a membros.'),
  ('editor', 'Editor', 'Criação, revisão e publicação de conteúdo editorial.'),
  ('admin', 'Administrador', 'Gestão administrativa e operacional da plataforma.')
on conflict (key) do update
  set display_name = excluded.display_name,
      description = excluded.description;

insert into public.permissions (key, description) values
  ('content.read', 'Consultar conteúdo publicado.'),
  ('content.create', 'Criar rascunhos editoriais.'),
  ('content.update', 'Editar conteúdo editorial.'),
  ('content.publish', 'Publicar conteúdo aprovado.'),
  ('profile.read', 'Consultar o próprio perfil.'),
  ('profile.update', 'Atualizar os campos permitidos do próprio perfil.'),
  ('account.member', 'Acessar recursos reservados a membros.'),
  ('users.read', 'Consultar usuários no painel administrativo.'),
  ('users.manage', 'Gerir contas e atribuições de acesso.'),
  ('orders.read', 'Consultar pedidos no painel administrativo.'),
  ('orders.manage', 'Gerir pedidos e reembolsos.'),
  ('audit.read', 'Consultar eventos de auditoria.'),
  ('system.manage', 'Gerir configurações administrativas.')
on conflict (key) do update
  set description = excluded.description;

-- Reader
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key = 'reader'
  and p.key in ('content.read', 'profile.read', 'profile.update')
on conflict do nothing;

-- Member inherits the reader baseline and adds member-only account access.
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key = 'member'
  and p.key in ('content.read', 'profile.read', 'profile.update', 'account.member')
on conflict do nothing;

-- Editor can work with content, but receives no user/payment administration privileges.
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key = 'editor'
  and p.key in (
    'content.read', 'content.create', 'content.update', 'content.publish',
    'profile.read', 'profile.update'
  )
on conflict do nothing;

-- Administrator receives the complete permission set.
insert into public.role_permissions (role_id, permission_id)
select r.id, p.id
from public.roles r
cross join public.permissions p
where r.key = 'admin'
on conflict do nothing;

alter table public.roles enable row level security;
alter table public.roles force row level security;
alter table public.permissions enable row level security;
alter table public.permissions force row level security;
alter table public.role_permissions enable row level security;
alter table public.role_permissions force row level security;
alter table public.user_roles enable row level security;
alter table public.user_roles force row level security;

revoke all on public.roles from anon, authenticated;
revoke all on public.permissions from anon, authenticated;
revoke all on public.role_permissions from anon, authenticated;
revoke all on public.user_roles from anon, authenticated;

grant select on public.roles to authenticated;
grant select on public.permissions to authenticated;
grant select on public.role_permissions to authenticated;
grant select on public.user_roles to authenticated;
grant insert, update, delete on public.user_roles to service_role;

drop policy if exists "roles_select_authenticated" on public.roles;
create policy "roles_select_authenticated" on public.roles
  for select to authenticated using (true);

drop policy if exists "permissions_select_authenticated" on public.permissions;
create policy "permissions_select_authenticated" on public.permissions
  for select to authenticated using (true);

drop policy if exists "role_permissions_select_authenticated" on public.role_permissions;
create policy "role_permissions_select_authenticated" on public.role_permissions
  for select to authenticated using (true);

drop policy if exists "user_roles_select_self" on public.user_roles;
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
