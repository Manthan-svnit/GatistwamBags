-- Run once in the Supabase SQL editor after 0001_init.sql

-- Allow signed-in users to read ONLY their own row from public.admin_users so the
-- server can verify admin membership using the anon key under RLS.
-- No write policies are added; admin membership is managed via the SQL editor or service role.
grant select on public.admin_users to authenticated;

create policy "Admin users can read own row"
  on public.admin_users
  for select
  to authenticated
  using (user_id = auth.uid());

-- SECURITY DEFINER helper with locked search_path returning whether the caller is an admin.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
