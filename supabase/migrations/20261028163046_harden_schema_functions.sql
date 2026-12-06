create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.is_pharmacist()
returns boolean
language sql
stable
set search_path = public
as $$
  select coalesce((select auth.jwt() -> 'app_metadata' ->> 'role') = 'pharmacist', false);
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;
