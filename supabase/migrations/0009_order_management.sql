-- Run once in the Supabase SQL editor after 0008_orders.sql

-- 1. Set client-confirmed standard shipping fee: ₹99 (9900 paise)
insert into public.site_settings (key, value)
values ('shipping_fee_paise', '9900'::jsonb)
on conflict (key) do update set value = excluded.value;

-- 2. Extend public.orders with status migration ('pending_payment' -> 'pending'),
--    separate payment_status ('unpaid' | 'paid'), and one-time stock flags.
alter table public.orders drop constraint if exists orders_status_check;
update public.orders set status = 'pending' where status = 'pending_payment';
alter table public.orders alter column status set default 'pending';
alter table public.orders
  add constraint orders_status_check
  check (status in ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled'));

alter table public.orders
  add column if not exists payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid', 'paid')),
  add column if not exists stock_deducted boolean not null default false,
  add column if not exists stock_restored boolean not null default false;

-- 3. Order status history table (immutable audit log)
create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  from_status text,
  to_status text not null,
  changed_by uuid references auth.users (id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists idx_order_status_history_order_id
  on public.order_status_history (order_id, created_at desc);

alter table public.order_status_history enable row level security;

revoke all on public.order_status_history from anon, authenticated;
grant select, insert on public.order_status_history to authenticated;
grant update on public.orders to authenticated;

create policy "Customers can read own order history"
  on public.order_status_history
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.orders o
      where o.id = order_status_history.order_id
        and o.user_id = auth.uid()
    )
  );

create policy "Admins can read all order history"
  on public.order_status_history
  for select
  to authenticated
  using (public.is_admin());

create policy "Admins can insert order history"
  on public.order_status_history
  for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins can update orders"
  on public.orders
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Backfill initial status history for any pre-existing orders
insert into public.order_status_history (order_id, from_status, to_status, note, created_at)
select o.id, null, o.status, 'Order placed', o.created_at
from public.orders o
where not exists (
  select 1 from public.order_status_history h where h.order_id = o.id
);

-- 4. Upgrade create_pending_order with:
--    - status = 'pending', payment_status = 'unpaid'
--    - initial status history row
--    - database-level anti-spam rate limits (per email/phone, per user, global)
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
  v_max_orders_per_contact_hour constant integer := 5;
  v_max_global_orders_10min constant integer := 60;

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
  v_recent_contact_count integer;
  v_recent_user_count integer;
  v_recent_global_count integer;
begin
  v_key := btrim(coalesce(p_idempotency_key, ''));
  if length(v_key) < 16 or length(v_key) > 64 or v_key !~ '^[A-Za-z0-9-]+$' then
    raise exception 'Invalid idempotency key' using errcode = '22023';
  end if;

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
  v_email := lower(btrim(coalesce(p_contact->>'email', '')));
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

  -- Anti-spam rate limits enforced inside the database transaction
  perform pg_advisory_xact_lock(hashtext('create_pending_order_rate_limit'));

  select count(*)
  into v_recent_contact_count
  from public.orders
  where created_at > now() - interval '1 hour'
    and (lower(contact_email) = v_email or contact_phone = v_phone);

  if v_recent_contact_count >= v_max_orders_per_contact_hour then
    raise exception 'Too many orders placed recently. Please wait and try again.'
      using errcode = 'P0001';
  end if;

  if v_caller_uid is not null then
    select count(*)
    into v_recent_user_count
    from public.orders
    where created_at > now() - interval '1 hour'
      and user_id = v_caller_uid;

    if v_recent_user_count >= v_max_orders_per_contact_hour then
      raise exception 'Too many orders placed recently. Please wait and try again.'
        using errcode = 'P0001';
    end if;
  end if;

  select count(*)
  into v_recent_global_count
  from public.orders
  where created_at > now() - interval '10 minutes';

  if v_recent_global_count >= v_max_global_orders_10min then
    raise exception 'Order system is busy right now. Please try again shortly.'
      using errcode = 'P0001';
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

  -- Validate items
  if jsonb_typeof(p_items) <> 'array' then
    raise exception 'Order items must be an array' using errcode = '22023';
  end if;
  v_item_count := jsonb_array_length(p_items);
  if v_item_count < 1 or v_item_count > v_max_lines then
    raise exception 'Order must contain between 1 and 50 items' using errcode = '22023';
  end if;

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
      id, order_number, idempotency_key, user_id, status, payment_status,
      stock_deducted, stock_restored,
      contact_name, contact_email, contact_phone,
      address_line1, address_line2, city, state, pin_code,
      subtotal_paise, shipping_paise, total_paise, currency
    )
    values (
      v_order_id, v_order_number, v_key, v_caller_uid, 'pending', 'unpaid',
      false, false,
      v_name, v_email, v_phone,
      v_line1, v_line2, v_city, v_state, v_pin_code,
      v_subtotal_paise, v_shipping_paise, v_total_paise, 'INR'
    );
  exception when unique_violation then
    select * into v_existing from public.orders where idempotency_key = v_key;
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
    order_id, product_id, variant_id,
    product_name, product_slug, variant_label, sku,
    unit_price_paise, quantity, line_total_paise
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

  insert into public.order_status_history (order_id, from_status, to_status, changed_by, note)
  values (v_order_id, null, 'pending', v_caller_uid, 'Order placed');

  return jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'status', 'pending',
    'subtotal_paise', v_subtotal_paise,
    'shipping_paise', v_shipping_paise,
    'total_paise', v_total_paise,
    'duplicate', false
  );
end;
$$;

revoke all on function public.create_pending_order(text, jsonb, jsonb, jsonb) from public;
grant execute on function public.create_pending_order(text, jsonb, jsonb, jsonb) to anon, authenticated;

-- 5. Admin-only atomic status transition RPC with one-time stock deduction & restore
create or replace function public.admin_transition_order_status(
  p_order_id uuid,
  p_new_status text,
  p_note text default null
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
  v_valid boolean := false;
  v_new_deducted boolean;
  v_new_restored boolean;
begin
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  if p_new_status not in ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled') then
    raise exception 'Invalid order status' using errcode = '22023';
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Order not found' using errcode = 'P0002';
  end if;

  if v_order.status = p_new_status then
    return;
  end if;

  -- Enforce valid transition graph
  if v_order.status = 'pending' and p_new_status in ('confirmed', 'cancelled') then
    v_valid := true;
  elsif v_order.status = 'confirmed' and p_new_status in ('shipped', 'cancelled') then
    v_valid := true;
  elsif v_order.status = 'shipped' and p_new_status = 'delivered' then
    v_valid := true;
  end if;

  if not v_valid then
    raise exception 'Cannot change order from % to %', v_order.status, p_new_status
      using errcode = '22023';
  end if;

  v_new_deducted := v_order.stock_deducted;
  v_new_restored := v_order.stock_restored;

  -- Deduct stock atomically and ONLY once when confirming
  if p_new_status = 'confirmed' and not v_order.stock_deducted then
    for v_item in
      select product_name, variant_id, quantity
      from public.order_items
      where order_id = v_order.id
      order by variant_id nulls last
    loop
      if v_item.variant_id is null then
        raise exception 'Cannot confirm order: variant no longer exists for %', v_item.product_name
          using errcode = '22023';
      end if;

      update public.product_variants
      set stock = stock - v_item.quantity
      where id = v_item.variant_id
        and stock >= v_item.quantity;

      if not found then
        raise exception 'Insufficient stock to confirm order for %', v_item.product_name
          using errcode = '22023';
      end if;
    end loop;

    v_new_deducted := true;
  end if;

  -- Restore stock atomically and ONLY once when cancelling a confirmed, unshipped order
  if v_order.status = 'confirmed'
     and p_new_status = 'cancelled'
     and v_order.stock_deducted
     and not v_order.stock_restored then
    for v_item in
      select variant_id, quantity
      from public.order_items
      where order_id = v_order.id
      order by variant_id nulls last
    loop
      if v_item.variant_id is not null then
        update public.product_variants
        set stock = stock + v_item.quantity
        where id = v_item.variant_id;
      end if;
    end loop;

    v_new_restored := true;
  end if;

  update public.orders
  set
    status = p_new_status,
    stock_deducted = v_new_deducted,
    stock_restored = v_new_restored
  where id = v_order.id;

  insert into public.order_status_history (order_id, from_status, to_status, changed_by, note)
  values (
    v_order.id,
    v_order.status,
    p_new_status,
    auth.uid(),
    nullif(btrim(coalesce(p_note, '')), '')
  );
end;
$$;

revoke all on function public.admin_transition_order_status(uuid, text, text) from public, anon;
grant execute on function public.admin_transition_order_status(uuid, text, text) to authenticated;

-- 6. Admin-only payment status update RPC ('unpaid' | 'paid')
create or replace function public.admin_set_order_payment_status(
  p_order_id uuid,
  p_payment_status text
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  if p_payment_status not in ('unpaid', 'paid') then
    raise exception 'Invalid payment status' using errcode = '22023';
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Order not found' using errcode = 'P0002';
  end if;

  if v_order.payment_status = p_payment_status then
    return;
  end if;

  update public.orders
  set payment_status = p_payment_status
  where id = v_order.id;

  insert into public.order_status_history (order_id, from_status, to_status, changed_by, note)
  values (
    v_order.id,
    v_order.status,
    v_order.status,
    auth.uid(),
    'Payment marked as ' || p_payment_status
  );
end;
$$;

revoke all on function public.admin_set_order_payment_status(uuid, text) from public, anon;
grant execute on function public.admin_set_order_payment_status(uuid, text) to authenticated;
