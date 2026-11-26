begin;

create table public.gym_status (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  is_on_gym boolean not null default false,
  updated_at timestamptz not null default pg_catalog.now()
);

create trigger gym_status_set_updated_at
before update on public.gym_status
for each row
execute function public.set_updated_at();

alter table public.gym_status enable row level security;
alter table public.gym_status force row level security;

revoke all on table public.gym_status from public, anon, authenticated;
grant select on table public.gym_status to authenticated;

create policy gym_status_select_directory
  on public.gym_status
  for select
  to authenticated
  using (true);

create policy gym_status_insert_own
  on public.gym_status
  for insert
  to authenticated
  with check (user_id = (select auth.uid()));

create policy gym_status_update_own
  on public.gym_status
  for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create function public.initialize_gym_status_for_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  insert into public.gym_status (user_id, is_on_gym)
  values (new.id, false)
  on conflict (user_id) do nothing;
  return new;
end;
$function$;

comment on function public.initialize_gym_status_for_profile() is
  'Creates a persistent Off Gym status when a registered profile is created.';

alter function public.initialize_gym_status_for_profile() owner to postgres;
revoke all on function public.initialize_gym_status_for_profile()
  from public, anon, authenticated, service_role;

create trigger profiles_initialize_gym_status
after insert on public.profiles
for each row
execute function public.initialize_gym_status_for_profile();

insert into public.gym_status (user_id, is_on_gym)
select profile.id, false
from public.profiles as profile
on conflict (user_id) do nothing;

create function public.get_gym_directory()
returns table (
  user_id uuid,
  display_name text,
  on_gym boolean
)
language sql
stable
security definer
set search_path = ''
as $function$
  select
    profile.id,
    profile.display_name,
    coalesce(status.is_on_gym, false)
  from public.profiles as profile
  left join public.gym_status as status
    on status.user_id = profile.id
  where (select auth.uid()) is not null
  order by
    coalesce(status.is_on_gym, false) desc,
    pg_catalog.lower(profile.display_name),
    profile.id;
$function$;

comment on function public.get_gym_directory() is
  'Returns only member IDs, registered display names, and gym status to authenticated users.';

alter function public.get_gym_directory() owner to postgres;
revoke all on function public.get_gym_directory() from public, anon, authenticated, service_role;
grant execute on function public.get_gym_directory() to authenticated;

create function public.set_my_gym_status(p_is_on_gym boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := (select auth.uid());
begin
  if v_user_id is null then
    raise exception using
      errcode = '42501',
      message = 'Authentication is required to update gym status';
  end if;

  insert into public.gym_status (user_id, is_on_gym)
  values (v_user_id, p_is_on_gym)
  on conflict (user_id)
  do update set is_on_gym = excluded.is_on_gym;
end;
$function$;

comment on function public.set_my_gym_status(boolean) is
  'Persists the authenticated user''s own gym status; callers cannot select a target user.';

alter function public.set_my_gym_status(boolean) owner to postgres;
revoke all on function public.set_my_gym_status(boolean) from public, anon, authenticated, service_role;
grant execute on function public.set_my_gym_status(boolean) to authenticated;

do $publication$
begin
  if not exists (
    select 1
    from pg_catalog.pg_publication
    where pubname = 'supabase_realtime'
  ) then
    raise exception 'Supabase Realtime publication supabase_realtime is missing';
  end if;

  if not exists (
    select 1
    from pg_catalog.pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'gym_status'
  ) then
    alter publication supabase_realtime add table public.gym_status;
  end if;
end;
$publication$;

notify pgrst, 'reload schema';

commit;
