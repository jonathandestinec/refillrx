-- Plans are created and activated only by the payment flow (service role),
-- so patients must not insert or update refill_plans from the browser:
-- doing so would activate a plan without paying.
drop policy if exists plans_patient_create on public.refill_plans;
drop policy if exists plans_patient_update on public.refill_plans;

-- An older, looser insert policy let a patient insert any order row for
-- themselves, including one already marked ready with a price.
drop policy if exists "Patients can request their own refills" on public.refill_orders;

-- Patients may only open a fresh request against their own active plan.
drop policy if exists orders_patient_create on public.refill_orders;
create policy orders_patient_create on public.refill_orders
  for insert to authenticated
  with check (
    (select auth.uid()) = patient_id
    and status = 'requested'
    and availability_confirmed = false
    and private_price_amount is null
    and pharmacist_note is null
    and reviewed_at is null
    and ready_at is null
    and completed_at is null
    and exists (
      select 1 from public.refill_plans p
      where p.id = refill_orders.plan_id
        and p.patient_id = (select auth.uid())
        and p.status = 'active'
        and p.medicine_id is not distinct from refill_orders.medicine_id
    )
  );

-- Duplicates of orders_patient_read / orders_pharmacist_update /
-- notifications_patient_read that predate the is_pharmacist() helper.
drop policy if exists "Patients can view their refill orders" on public.refill_orders;
drop policy if exists "Pharmacists can view refill orders" on public.refill_orders;
drop policy if exists "Pharmacists can update refill orders" on public.refill_orders;
drop policy if exists "Patients can view their notifications" on public.notifications;

-- Mani prices in naira.
alter table public.refill_orders alter column private_price_currency set default 'NGN';
