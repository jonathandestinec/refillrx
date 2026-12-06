-- The pharmacist workspace must display patient details (queue, messages,
-- history). Patients remain limited to their own profile.
drop policy if exists "profiles_pharmacist_read" on public.profiles;
create policy "profiles_pharmacist_read"
  on public.profiles for select
  using (is_pharmacist());
