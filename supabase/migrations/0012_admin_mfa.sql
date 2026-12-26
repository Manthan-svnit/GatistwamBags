-- Run once in the Supabase SQL editor after 0011_invoices.sql

-- Optional authenticator-app 2FA (TOTP) enforcement for admins in the database.
-- Default is false so existing admins are NOT locked out.
-- Once an admin enables 2FA at /admin/security, mfa_required becomes true and
-- public.is_admin() requires a verified aal2 JWT on EVERY admin RLS policy and RPC.
--
-- RECOVERY (if the owner loses their authenticator device):
--   1. Supabase Dashboard -> Authentication -> Users -> open the owner account ->
--      remove/unenroll the TOTP factor.
--   2. Run in the SQL Editor:
--        update public.admin_users set mfa_required = false where email = 'YOUR_ADMIN_EMAIL';
--   3. Sign in normally and re-enroll a new authenticator app at /admin/security.

alter table public.admin_users
  add column if not exists mfa_required boolean not null default false;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users au
    where au.user_id = auth.uid()
      and (
        not au.mfa_required
        or coalesce(auth.jwt()->>'aal', 'aal1') = 'aal2'
      )
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Lets an admin opt themselves in/out of DB-enforced 2FA.
-- Turning 2FA OFF requires a live aal2 session so a stolen password cannot bypass it.
create or replace function public.admin_set_own_mfa_required(p_required boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_current_aal text := coalesce(auth.jwt()->>'aal', 'aal1');
  v_exists boolean;
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select exists (
    select 1 from public.admin_users where user_id = v_uid
  ) into v_exists;

  if not v_exists then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  if v_current_aal <> 'aal2' then
    raise exception 'Verify your authenticator code (aal2) before changing 2FA settings'
      using errcode = '42501';
  end if;

  update public.admin_users
  set mfa_required = p_required
  where user_id = v_uid;
end;
$$;

revoke all on function public.admin_set_own_mfa_required(boolean) from public, anon;
grant execute on function public.admin_set_own_mfa_required(boolean) to authenticated;
