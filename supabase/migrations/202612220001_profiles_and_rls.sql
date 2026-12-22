-- AVANTY identity profile baseline.
-- This migration is executed only against an explicitly provisioned PostgreSQL database.
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.profiles force row level security;

revoke all on public.profiles from anon;
revoke all on public.profiles from authenticated;
grant select, insert on public.profiles to authenticated;
grant update (display_name, avatar_url, updated_at) on public.profiles to authenticated;

drop policy if exists "profile_select_self" on public.profiles;
create policy "profile_select_self" on public.profiles
  for select to authenticated using (auth.uid() = id);

drop policy if exists "profile_insert_self" on public.profiles;
create policy "profile_insert_self" on public.profiles
  for insert to authenticated with check (auth.uid() = id);

drop policy if exists "profile_update_self" on public.profiles;
create policy "profile_update_self" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_profile on auth.users;
create trigger on_auth_user_created_profile
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
