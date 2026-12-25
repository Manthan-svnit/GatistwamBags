-- Run once in the Supabase SQL editor after 0006_admin_content.sql

-- Customer profiles: each signed-in user can read and write ONLY their own row.
-- Email stays in auth.users (read-only on /account).
create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  phone text check (phone is null or phone ~ '^[6-9][0-9]{9}$'),
  address_line1 text,
  address_line2 text,
  city text,
  state text,
  pin_code text check (pin_code is null or pin_code ~ '^[1-9][0-9]{5}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

revoke all on public.profiles from anon;
grant select, insert, update on public.profiles to authenticated;

create policy "Users can read own profile"
  on public.profiles
  for select
  to authenticated
  using (user_id = auth.uid());

create policy "Users can insert own profile"
  on public.profiles
  for insert
  to authenticated
  with check (user_id = auth.uid());

create policy "Users can update own profile"
  on public.profiles
  for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
