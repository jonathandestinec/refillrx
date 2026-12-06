-- Participants mark other-party messages as read; nobody rewrites a message's body.
drop policy if exists "Order participants can mark messages read" on public.refill_order_messages;
create policy "Order participants can mark messages read"
  on public.refill_order_messages for update
  using (
    sender_id <> auth.uid()
    and (
      exists (select 1 from public.refill_orders where refill_orders.id = refill_order_messages.order_id and refill_orders.patient_id = auth.uid())
      or exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'pharmacist')
    )
  )
  with check (
    sender_id <> auth.uid()
    and (
      exists (select 1 from public.refill_orders where refill_orders.id = refill_order_messages.order_id and refill_orders.patient_id = auth.uid())
      or exists (select 1 from public.profiles where profiles.id = auth.uid() and profiles.role = 'pharmacist')
    )
  );
