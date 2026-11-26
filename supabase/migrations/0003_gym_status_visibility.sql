begin;

create function public.can_read_gym_status(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select (select auth.uid()) is not null
    and (
      p_user_id = (select auth.uid())
      or exists (
        select 1
        from public.profiles as profile
        where profile.id = p_user_id
          and profile.profile_visibility = 'members'
      )
    );
$function$;

comment on function public.can_read_gym_status(uuid) is
  'Allows authenticated users to read their own gym status and members-visible statuses.';

alter function public.can_read_gym_status(uuid) owner to postgres;
revoke all on function public.can_read_gym_status(uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.can_read_gym_status(uuid) to authenticated;

drop policy if exists gym_status_select_directory on public.gym_status;

create policy gym_status_select_visible
  on public.gym_status
  for select
  to authenticated
  using ((select public.can_read_gym_status(user_id)));

create or replace function public.get_gym_directory()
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
    and (
      profile.id = (select auth.uid())
      or profile.profile_visibility = 'members'
    )
  order by
    coalesce(status.is_on_gym, false) desc,
    pg_catalog.lower(profile.display_name),
    profile.id;
$function$;

alter function public.get_gym_directory() owner to postgres;
revoke all on function public.get_gym_directory() from public, anon, authenticated, service_role;
grant execute on function public.get_gym_directory() to authenticated;

notify pgrst, 'reload schema';

commit;
