-- Run once in the Supabase SQL editor after 0007_profiles.sql

-- Pending orders and immutable line-item snapshots. All money is integer PAISE.
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  idempotency_key text not null unique,
  user_id uuid null references auth.users (id) on delete set null,
  status text not null default 'pending_payment'
    check (status in ('pending_payment', 'confirmed', 'shipped', 'delivered', 'cancelled')),
  contact_name text not null,
  contact_email text not null,
  contact_phone text not null check (contact_phone ~ '^[6-9][0-9]{9}$'),
  address_line1 text not null,
  address_line2 text,
  city text not null,
  state text not null,
  pin_code text not null check (pin_code ~ '^[1-9][0-9]{5}$'),
  subtotal_paise integer not null check (subtotal_paise >= 0),
  shipping_paise integer not null check (shipping_paise >= 0),
  total_paise integer not null check (total_paise = subtotal_paise + shipping_paise),
  currency text not null default 'INR' check (currency = 'INR'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid null references public.products (id) on delete set null,
  variant_id uuid null references public.product_variants (id) on delete set null,
  product_name text not null,
  product_slug text not null,
  variant_label text not null,
  sku text,
  unit_price_paise integer not null check (unit_price_paise >= 0),
  quantity integer not null check (quantity between 1 and 10),
  line_total_paise integer not null check (line_total_paise = unit_price_paise * quantity),
  created_at timestamptz not null default now()
);

create index idx_orders_user_id on public.orders (user_id);
create index idx_orders_created_at on public.orders (created_at desc);
create index idx_order_items_order_id on public.order_items (order_id);

create trigger set_orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Lock down direct table access: NO direct writes for anon or authenticated,
-- and NO reads for anon (guests cannot enumerate or read any orders).
revoke all on public.orders from anon, authenticated;
revoke all on public.order_items from anon, authenticated;
grant select on public.orders to authenticated;
grant select on public.order_items to authenticated;

create policy "Customers can read own orders"
  on public.orders
  for select
  to authenticated
  using (user_id = auth.uid());

create policy "Admins can read all orders"
  on public.orders
  for select
  to authenticated
  using (public.is_admin());

create policy "Customers can read own order items"
  on public.order_items
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.orders o
      where o.id = order_items.order_id
        and o.user_id = auth.uid()
    )
  );

create policy "Admins can read all order items"
  on public.order_items
  for select
  to authenticated
  using (public.is_admin());

-- Atomic RPC callable by guests (anon) and logged-in users (authenticated).
-- SECURITY DEFINER with locked search_path because direct writes on orders and
-- order_items are intentionally forbidden. Re-validates EVERY field, reads
-- prices and stock exclusively from the database, computes shipping and totals
-- server-side, prevents duplicate orders via idempotency_key, and does NOT
-- decrement stock (payment is not integrated yet).
create or replace function public.create_pending_order(
  p_idempotency_key text,
  p_contact jsonb,
  p_address jsonb,
  p_items jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_free_shipping_threshold constant integer := 99900;
  v_max_qty_per_line constant integer := 10;
  v_max_lines constant integer := 50;

  v_key text;
  v_caller_uid uuid := auth.uid();
  v_existing public.orders%rowtype;

  v_name text;
  v_email text;
  v_phone text;
  v_line1 text;
  v_line2 text;
  v_city text;
  v_state text;
  v_pin_code text;

  v_item jsonb;
  v_product_id uuid;
  v_variant_id uuid;
  v_quantity integer;
  v_pair_key text;
  v_seen_pairs text[] := '{}';
  v_item_count integer;

  v_prod record;
  v_subtotal_paise integer := 0;
  v_shipping_setting jsonb;
  v_shipping_paise integer;
  v_total_paise integer;
  v_order_id uuid;
  v_order_number text;
  v_line_rows jsonb := '[]'::jsonb;
begin
  -- Idempotency key validation
  v_key := btrim(coalesce(p_idempotency_key, ''));
  if length(v_key) < 16 or length(v_key) > 64 or v_key !~ '^[A-Za-z0-9-]+$' then
    raise exception 'Invalid idempotency key' using errcode = '22023';
  end if;

  -- Return existing order on duplicate submit (never expose another user's order)
  select *
  into v_existing
  from public.orders
  where idempotency_key = v_key;

  if found then
    if v_existing.user_id is distinct from v_caller_uid then
      raise exception 'Invalid idempotency key' using errcode = '22023';
    end if;

    return jsonb_build_object(
      'order_id', v_existing.id,
      'order_number', v_existing.order_number,
      'status', v_existing.status,
      'subtotal_paise', v_existing.subtotal_paise,
      'shipping_paise', v_existing.shipping_paise,
      'total_paise', v_existing.total_paise,
      'duplicate', true
    );
  end if;

  -- Validate contact
  v_name := btrim(coalesce(p_contact->>'name', ''));
  v_email := btrim(coalesce(p_contact->>'email', ''));
  v_phone := btrim(coalesce(p_contact->>'phone', ''));

  if length(v_name) < 1 or length(v_name) > 80 then
    raise exception 'Enter a valid name' using errcode = '22023';
  end if;

  if length(v_email) < 5 or length(v_email) > 160 or v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Enter a valid email address' using errcode = '22023';
  end if;

  if v_phone !~ '^[6-9][0-9]{9}$' then
    raise exception 'Enter a valid 10-digit Indian mobile number' using errcode = '22023';
  end if;

  -- Validate Indian address
  v_line1 := btrim(coalesce(p_address->>'line1', ''));
  v_line2 := nullif(btrim(coalesce(p_address->>'line2', '')), '');
  v_city := btrim(coalesce(p_address->>'city', ''));
  v_state := btrim(coalesce(p_address->>'state', ''));
  v_pin_code := btrim(coalesce(p_address->>'pin_code', ''));

  if length(v_line1) < 1 or length(v_line1) > 160 then
    raise exception 'Enter address line 1' using errcode = '22023';
  end if;

  if v_line2 is not null and length(v_line2) > 160 then
    raise exception 'Address line 2 is too long' using errcode = '22023';
  end if;

  if length(v_city) < 1 or length(v_city) > 80 then
    raise exception 'Enter city' using errcode = '22023';
  end if;

  if length(v_state) < 1 or length(v_state) > 80 then
    raise exception 'Select a state' using errcode = '22023';
  end if;

  if v_pin_code !~ '^[1-9][0-9]{5}$' then
    raise exception 'Enter a valid 6-digit Indian PIN code' using errcode = '22023';
  end if;

  -- Validate items array
  if jsonb_typeof(p_items) <> 'array' then
    raise exception 'Order items must be an array' using errcode = '22023';
  end if;

  v_item_count := jsonb_array_length(p_items);
  if v_item_count < 1 or v_item_count > v_max_lines then
    raise exception 'Order must contain between 1 and 50 items' using errcode = '22023';
  end if;

  -- Resolve every line from the database (never trust browser prices/names)
  for v_item in select value from jsonb_array_elements(p_items)
  loop
    begin
      v_product_id := (v_item->>'product_id')::uuid;
      v_variant_id := (v_item->>'variant_id')::uuid;
    exception when others then
      raise exception 'Invalid product or variant id' using errcode = '22023';
    end;

    if coalesce(v_item->>'quantity', '') !~ '^[0-9]+$' then
      raise exception 'Quantity must be a whole number' using errcode = '22023';
    end if;

    v_quantity := (v_item->>'quantity')::integer;
    if v_quantity < 1 or v_quantity > v_max_qty_per_line then
      raise exception 'Quantity per item must be between 1 and 10' using errcode = '22023';
    end if;

    v_pair_key := v_product_id::text || ':' || v_variant_id::text;
    if v_pair_key = any(v_seen_pairs) then
      raise exception 'Duplicate item in order' using errcode = '22023';
    end if;
    v_seen_pairs := array_append(v_seen_pairs, v_pair_key);

    select
      p.id as product_id,
      p.name as product_name,
      p.slug as product_slug,
      v.id as variant_id,
      coalesce(nullif(btrim(v.label), ''), 'Default') as variant_label,
      v.sku,
      v.price_paise,
      v.stock
    into v_prod
    from public.products p
    join public.product_variants v on v.product_id = p.id
    where p.id = v_product_id
      and v.id = v_variant_id
      and p.status = 'published'
      and v.is_active = true;

    if not found then
      raise exception 'One or more items are no longer available' using errcode = '22023';
    end if;

    if v_prod.price_paise is null or v_prod.price_paise <= 0 then
      raise exception 'One or more items do not have a valid price' using errcode = '22023';
    end if;

    if v_prod.stock < v_quantity then
      raise exception 'Insufficient stock for %', v_prod.product_name using errcode = '22023';
    end if;

    -- Overflow-safe accumulation
    v_subtotal_paise := v_subtotal_paise + (v_prod.price_paise * v_quantity);
    v_line_rows := v_line_rows || jsonb_build_object(
      'product_id', v_prod.product_id,
      'variant_id', v_prod.variant_id,
      'product_name', v_prod.product_name,
      'product_slug', v_prod.product_slug,
      'variant_label', v_prod.variant_label,
      'sku', v_prod.sku,
      'unit_price_paise', v_prod.price_paise,
      'quantity', v_quantity,
      'line_total_paise', v_prod.price_paise * v_quantity
    );
  end loop;

  -- Compute shipping strictly on the server (never invent a fee)
  if v_subtotal_paise >= v_free_shipping_threshold then
    v_shipping_paise := 0;
  else
    select value
    into v_shipping_setting
    from public.site_settings
    where key = 'shipping_fee_paise';

    if v_shipping_setting is null
       or jsonb_typeof(v_shipping_setting) <> 'number'
       or (v_shipping_setting::text)::numeric <> floor((v_shipping_setting::text)::numeric)
       or (v_shipping_setting::text)::integer < 0 then
      raise exception 'Shipping fee is not configured' using errcode = '22023';
    end if;

    v_shipping_paise := (v_shipping_setting::text)::integer;
  end if;

  v_total_paise := v_subtotal_paise + v_shipping_paise;
  v_order_id := gen_random_uuid();
  v_order_number := 'GTW-' || upper(substr(replace(v_order_id::text, '-', ''), 1, 8));

  begin
    insert into public.orders (
      id,
      order_number,
      idempotency_key,
      user_id,
      status,
      contact_name,
      contact_email,
      contact_phone,
      address_line1,
      address_line2,
      city,
      state,
      pin_code,
      subtotal_paise,
      shipping_paise,
      total_paise,
      currency
    )
    values (
      v_order_id,
      v_order_number,
      v_key,
      v_caller_uid,
      'pending_payment',
      v_name,
      v_email,
      v_phone,
      v_line1,
      v_line2,
      v_city,
      v_state,
      v_pin_code,
      v_subtotal_paise,
      v_shipping_paise,
      v_total_paise,
      'INR'
    );
  exception when unique_violation then
    select *
    into v_existing
    from public.orders
    where idempotency_key = v_key;

    if found and v_existing.user_id is not distinct from v_caller_uid then
      return jsonb_build_object(
        'order_id', v_existing.id,
        'order_number', v_existing.order_number,
        'status', v_existing.status,
        'subtotal_paise', v_existing.subtotal_paise,
        'shipping_paise', v_existing.shipping_paise,
        'total_paise', v_existing.total_paise,
        'duplicate', true
      );
    end if;
    raise;
  end;

  insert into public.order_items (
    order_id,
    product_id,
    variant_id,
    product_name,
    product_slug,
    variant_label,
    sku,
    unit_price_paise,
    quantity,
    line_total_paise
  )
  select
    v_order_id,
    (elem->>'product_id')::uuid,
    (elem->>'variant_id')::uuid,
    elem->>'product_name',
    elem->>'product_slug',
    elem->>'variant_label',
    elem->>'sku',
    (elem->>'unit_price_paise')::integer,
    (elem->>'quantity')::integer,
    (elem->>'line_total_paise')::integer
  from jsonb_array_elements(v_line_rows) as elem;

  return jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'status', 'pending_payment',
    'subtotal_paise', v_subtotal_paise,
    'shipping_paise', v_shipping_paise,
    'total_paise', v_total_paise,
    'duplicate', false
  );
end;
$$;

revoke all on function public.create_pending_order(text, jsonb, jsonb, jsonb) from public;
grant execute on function public.create_pending_order(text, jsonb, jsonb, jsonb) to anon, authenticated;
