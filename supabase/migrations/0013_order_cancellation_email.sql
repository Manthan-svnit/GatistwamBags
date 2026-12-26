-- Run once in the Supabase SQL editor after 0012_admin_mfa.sql
--
-- Adds:
--   1. Customer-visible cancellation message and cancellation email delivery
--      tracking columns on public.orders (kept separate from internal
--      order_status_history.note).
--   2. Cancelled invoice markers (cancelled_at, cancelled_reason) on
--      public.invoices while keeping issued invoice snapshots immutable.
--   3. Admin-only atomic RPC public.admin_cancel_order(...) that cancels an
--      order, restores stock once (if confirmed & deducted), marks any issued
--      invoice as cancelled, records internal history separately from the
--      customer message, and returns whether THIS call performed the
--      transition (to prevent duplicate automatic emails).
--   4. Updates public.admin_transition_order_status(...) so direct calls with
--      p_new_status = 'cancelled' also mark any issued invoice as cancelled.
--   5. Admin-only RPC public.admin_record_cancellation_email_result(...) to
--      persist sent/failed state, error text, and attempt count.
--
-- NOTE FOR GSTIN:
-- If a GSTIN is later configured in site_settings, GST law (Section 34, CGST
-- Act) requires issuing a sequential Credit Note referencing the original tax
-- invoice number/date (with taxable value + CGST/SGST/IGST reversal and GSTR-1
-- Table 9B reporting) rather than simply stamping a tax invoice cancelled.

alter table public.orders
  add column if not exists cancellation_message text
    check (cancellation_message is null or char_length(cancellation_message) <= 500),
  add column if not exists cancellation_email_status text
    check (cancellation_email_status is null or cancellation_email_status in ('pending', 'sent', 'failed')),
  add column if not exists cancellation_email_sent_at timestamptz,
  add column if not exists cancellation_email_error text
    check (cancellation_email_error is null or char_length(cancellation_email_error) <= 500),
  add column if not exists cancellation_email_attempts integer not null default 0
    check (cancellation_email_attempts >= 0);

alter table public.invoices
  add column if not exists cancelled_at timestamptz,
  add column if not exists cancelled_reason text
    check (cancelled_reason is null or char_length(cancelled_reason) <= 500);

-- Keep existing 3-arg RPC signature, adding invoice cancellation when cancelling.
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
    stock_restored = v_new_restored,
    cancellation_email_status = case
      when p_new_status = 'cancelled' and cancellation_email_status is null then 'pending'
      else cancellation_email_status
    end
  where id = v_order.id;

  -- Mark any issued invoice as cancelled (snapshot values remain untouched).
  if p_new_status = 'cancelled' then
    update public.invoices
    set cancelled_at = now()
    where order_id = v_order.id
      and cancelled_at is null;
  end if;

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

-- Dedicated atomic cancellation RPC supporting separate internal note and
-- customer-facing message, returning whether this call performed the transition.
create or replace function public.admin_cancel_order(
  p_order_id uuid,
  p_internal_note text default null,
  p_customer_message text default null
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_order public.orders%rowtype;
  v_item record;
  v_new_restored boolean;
  v_clean_note text := nullif(btrim(coalesce(p_internal_note, '')), '');
  v_clean_customer_msg text := nullif(btrim(coalesce(p_customer_message, '')), '');
  v_invoice_cancelled boolean := false;
begin
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  if v_clean_customer_msg is not null and char_length(v_clean_customer_msg) > 500 then
    raise exception 'Customer message must be 500 characters or fewer' using errcode = '22023';
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Order not found' using errcode = 'P0002';
  end if;

  if v_order.status = 'cancelled' then
    return jsonb_build_object(
      'transitioned', false,
      'already_cancelled', true,
      'cancellation_email_sent_at', v_order.cancellation_email_sent_at,
      'invoice_cancelled', false
    );
  end if;

  if v_order.status not in ('pending', 'confirmed') then
    raise exception 'Cannot change order from % to cancelled', v_order.status
      using errcode = '22023';
  end if;

  v_new_restored := v_order.stock_restored;

  -- Restore stock atomically and ONLY once when cancelling a confirmed, unshipped order
  if v_order.status = 'confirmed'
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
    status = 'cancelled',
    stock_restored = v_new_restored,
    cancellation_message = v_clean_customer_msg,
    cancellation_email_status = 'pending',
    cancellation_email_error = null
  where id = v_order.id;

  -- Mark any issued invoice as cancelled without altering original snapshots.
  update public.invoices
  set
    cancelled_at = now(),
    cancelled_reason = v_clean_customer_msg
  where order_id = v_order.id
    and cancelled_at is null;

  v_invoice_cancelled := found;

  -- Store only the INTERNAL note in order_status_history (never exposed to customers).
  insert into public.order_status_history (order_id, from_status, to_status, changed_by, note)
  values (
    v_order.id,
    v_order.status,
    'cancelled',
    auth.uid(),
    v_clean_note
  );

  return jsonb_build_object(
    'transitioned', true,
    'already_cancelled', false,
    'cancellation_email_sent_at', null,
    'invoice_cancelled', v_invoice_cancelled
  );
end;
$$;

revoke all on function public.admin_cancel_order(uuid, text, text) from public, anon;
grant execute on function public.admin_cancel_order(uuid, text, text) to authenticated;

-- Admin-only RPC to record cancellation email delivery outcome.
create or replace function public.admin_record_cancellation_email_result(
  p_order_id uuid,
  p_sent boolean,
  p_error text default null
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_clean_error text := left(nullif(btrim(coalesce(p_error, '')), ''), 500);
begin
  if not public.is_admin() then
    raise exception 'Admin access required' using errcode = '42501';
  end if;

  update public.orders
  set
    cancellation_email_status = case when p_sent then 'sent' else 'failed' end,
    cancellation_email_sent_at = case when p_sent then coalesce(cancellation_email_sent_at, now()) else cancellation_email_sent_at end,
    cancellation_email_error = case when p_sent then null else v_clean_error end,
    cancellation_email_attempts = cancellation_email_attempts + 1
  where id = p_order_id
    and status = 'cancelled';

  if not found then
    raise exception 'Cancelled order not found' using errcode = 'P0002';
  end if;
end;
$$;

revoke all on function public.admin_record_cancellation_email_result(uuid, boolean, text) from public, anon;
grant execute on function public.admin_record_cancellation_email_result(uuid, boolean, text) to authenticated;
