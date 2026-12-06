-- Patients must never change order state; status transitions are pharmacist-only.
drop policy if exists "orders_patient_update" on public.refill_orders;

-- Private per-medicine reference price. Pharmacist-only knowledge: patients
-- never see an amount until the pharmacist confirms it on the order.
alter table public.medicines
  add column if not exists reference_price_ngn numeric(10,2) check (reference_price_ngn >= 0);

-- At most one open refill order per plan (blocks double-submit races).
create unique index if not exists refill_orders_open_per_plan_unique
  on public.refill_orders (plan_id)
  where status in ('requested', 'reviewing', 'ready');

-- Message read tracking for unread conversation states.
alter table public.refill_order_messages add column if not exists read_at timestamptz;
create index if not exists refill_order_messages_unread_idx
  on public.refill_order_messages (order_id, created_at)
  where read_at is null;
