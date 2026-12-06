create table if not exists public.refill_plan_drafts (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles(id) on delete cascade,
  medicine_id uuid not null references public.medicines(id),
  instructions text,
  frequency_days integer not null check (frequency_days > 0),
  next_refill_date date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours')
);

create index if not exists refill_plan_drafts_patient_idx
  on public.refill_plan_drafts (patient_id, created_at desc);

drop trigger if exists refill_plan_drafts_set_updated_at on public.refill_plan_drafts;
create trigger refill_plan_drafts_set_updated_at
before update on public.refill_plan_drafts
for each row execute function public.set_updated_at();

alter table public.refill_plan_drafts enable row level security;

grant select, insert, update, delete on public.refill_plan_drafts to authenticated;

drop policy if exists "plan_drafts_patient_read" on public.refill_plan_drafts;
create policy "plan_drafts_patient_read"
on public.refill_plan_drafts for select
to authenticated
using ((select auth.uid()) = patient_id);

drop policy if exists "plan_drafts_patient_create" on public.refill_plan_drafts;
create policy "plan_drafts_patient_create"
on public.refill_plan_drafts for insert
to authenticated
with check ((select auth.uid()) = patient_id);

drop policy if exists "plan_drafts_patient_update" on public.refill_plan_drafts;
create policy "plan_drafts_patient_update"
on public.refill_plan_drafts for update
to authenticated
using ((select auth.uid()) = patient_id)
with check ((select auth.uid()) = patient_id);

drop policy if exists "plan_drafts_patient_delete" on public.refill_plan_drafts;
create policy "plan_drafts_patient_delete"
on public.refill_plan_drafts for delete
to authenticated
using ((select auth.uid()) = patient_id);
