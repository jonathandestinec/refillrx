alter table public.refill_plans add column if not exists draft_id uuid references public.refill_plan_drafts(id) on delete set null;
create unique index if not exists refill_plans_draft_id_unique on public.refill_plans(draft_id) where draft_id is not null;
