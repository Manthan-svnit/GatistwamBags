-- Run once in the Supabase SQL editor after 0010_checkout_hardening.sql

-- Sequential invoice numbering (assigned once per order, never reused or mutated)
create sequence if not exists public.invoice_number_seq start with 1 increment by 1;

-- Immutable invoice snapshots. All money is integer PAISE.
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders (id) on delete cascade,
  invoice_number text not null unique,
  invoice_date timestamptz not null default now(),
  is_gst_invoice boolean not null default false,
  gst_blocked boolean not null default false,
  business_snapshot jsonb not null,
  customer_snapshot jsonb not null,
  order_snapshot jsonb not null,
  emailed_at timestamptz,
  email_attempts integer not null default 0 check (email_attempts >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_invoices_order_id on public.invoices (order_id);

alter table public.invoices enable row level security;

revoke all on public.invoices from anon, authenticated;
grant select, insert, update on public.invoices to authenticated;
grant usage, select on sequence public.invoice_number_seq to authenticated;

create policy "Customers can read own invoices"
  on public.invoices
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.orders o
      where o.id = invoices.order_id
        and o.user_id = auth.uid()
    )
  );

create policy "Admins can read all invoices"
  on public.invoices
  for select
  to authenticated
  using (public.is_admin());

create policy "Admins can insert invoices"
  on public.invoices
  for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins can update invoices"
  on public.invoices
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Admin-only RPC: creates (or returns existing) immutable invoice snapshot for an order.
-- Sequential invoice number is assigned strictly once using invoice_number_seq.
-- If a GSTIN is set in site_settings, gst_blocked is flagged true so GST tax invoices
-- are NOT sent until HSN/rate/CGST/SGST/IGST rules are configured.
create or replace function public.admin_ensure_order_invoice(p_order_id uuid)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_existing public.invoices%rowtype;
  v_order public.orders%rowtype;
  v_items jsonb;
  v_business_name text := '';
  v_address text := '';
  v_email text := '';
  v_phone text := '';
  v_gstin text := '';
  v_gst_blocked boolean := false;
  v_seq bigint;
  v_inv_number text;
  v_business_snapshot jsonb;
  v_customer_snapshot jsonb;
  v_order_snapshot jsonb;
begin
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Order not found' using errcode = 'P0002';
  end if;

  -- Return existing immutable snapshot untouched if already generated
  select * into v_existing
  from public.invoices
  where order_id = p_order_id;

  if found then
    return jsonb_build_object(
      'id', v_existing.id,
      'order_id', v_existing.order_id,
      'invoice_number', v_existing.invoice_number,
      'invoice_date', v_existing.invoice_date,
      'is_gst_invoice', v_existing.is_gst_invoice,
      'gst_blocked', v_existing.gst_blocked,
      'business_snapshot', v_existing.business_snapshot,
      'customer_snapshot', v_existing.customer_snapshot,
      'order_snapshot', v_existing.order_snapshot,
      'emailed_at', v_existing.emailed_at,
      'email_attempts', v_existing.email_attempts,
      'created', false
    );
  end if;

  select coalesce(trim(both '"' from value::text), '') into v_business_name
  from public.site_settings where key = 'business_name';
  select coalesce(trim(both '"' from value::text), '') into v_address
  from public.site_settings where key = 'address';
  select coalesce(trim(both '"' from value::text), '') into v_email
  from public.site_settings where key = 'email';
  select coalesce(trim(both '"' from value::text), '') into v_phone
  from public.site_settings where key = 'phone';
  select coalesce(trim(both '"' from value::text), '') into v_gstin
  from public.site_settings where key = 'gstin';

  v_gstin := btrim(coalesce(v_gstin, ''));
  if v_gstin <> '' and lower(v_gstin) not like '%todo%' then
    v_gst_blocked := true;
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'product_name', oi.product_name,
        'variant_label', oi.variant_label,
        'sku', oi.sku,
        'quantity', oi.quantity,
        'unit_price_paise', oi.unit_price_paise,
        'line_total_paise', oi.line_total_paise
      )
      order by oi.created_at asc
    ),
    '[]'::jsonb
  )
  into v_items
  from public.order_items oi
  where oi.order_id = v_order.id;

  v_seq := nextval('public.invoice_number_seq');
  v_inv_number := 'GTW-INV-' || lpad(v_seq::text, 5, '0');

  v_business_snapshot := jsonb_build_object(
    'brand', 'Gatistwam',
    'business_name', btrim(coalesce(v_business_name, '')),
    'address', btrim(coalesce(v_address, '')),
    'email', btrim(coalesce(v_email, '')),
    'phone', btrim(coalesce(v_phone, '')),
    'gstin', case when v_gst_blocked then v_gstin else '' end
  );

  v_customer_snapshot := jsonb_build_object(
    'name', v_order.contact_name,
    'email', v_order.contact_email,
    'phone', v_order.contact_phone,
    'address_line1', v_order.address_line1,
    'address_line2', v_order.address_line2,
    'city', v_order.city,
    'state', v_order.state,
    'pin_code', v_order.pin_code
  );

  v_order_snapshot := jsonb_build_object(
    'order_number', v_order.order_number,
    'payment_status', v_order.payment_status,
    'payment_method', 'Direct / Manual',
    'subtotal_paise', v_order.subtotal_paise,
    'shipping_paise', v_order.shipping_paise,
    'total_paise', v_order.total_paise,
    'currency', v_order.currency,
    'items', v_items
  );

  insert into public.invoices (
    order_id,
    invoice_number,
    is_gst_invoice,
    gst_blocked,
    business_snapshot,
    customer_snapshot,
    order_snapshot
  )
  values (
    v_order.id,
    v_inv_number,
    false,
    v_gst_blocked,
    v_business_snapshot,
    v_customer_snapshot,
    v_order_snapshot
  )
  returning * into v_existing;

  return jsonb_build_object(
    'id', v_existing.id,
    'order_id', v_existing.order_id,
    'invoice_number', v_existing.invoice_number,
    'invoice_date', v_existing.invoice_date,
    'is_gst_invoice', v_existing.is_gst_invoice,
    'gst_blocked', v_existing.gst_blocked,
    'business_snapshot', v_existing.business_snapshot,
    'customer_snapshot', v_existing.customer_snapshot,
    'order_snapshot', v_existing.order_snapshot,
    'emailed_at', v_existing.emailed_at,
    'email_attempts', v_existing.email_attempts,
    'created', true
  );
end;
$$;

revoke all on function public.admin_ensure_order_invoice(uuid) from public, anon;
grant execute on function public.admin_ensure_order_invoice(uuid) to authenticated;
