create extension if not exists pgtap with schema extensions;

begin;

select extensions.plan(11);

select extensions.has_table('public', 'gym_status', 'gym status table exists');

select extensions.ok(
  (
    select relrowsecurity and relforcerowsecurity
    from pg_catalog.pg_class
    where oid = 'public.gym_status'::regclass
  ),
  'RLS is enabled and forced on gym status'
);

select extensions.ok(
  not has_table_privilege('anon', 'public.gym_status', 'SELECT')
  and has_table_privilege('authenticated', 'public.gym_status', 'SELECT')
  and not has_table_privilege('authenticated', 'public.gym_status', 'INSERT')
  and not has_table_privilege('authenticated', 'public.gym_status', 'UPDATE')
  and not has_table_privilege('authenticated', 'public.gym_status', 'DELETE'),
  'authenticated users can read status but cannot modify table rows directly'
);

select extensions.ok(
  not has_function_privilege('anon', 'public.get_gym_directory()', 'EXECUTE')
  and has_function_privilege('authenticated', 'public.get_gym_directory()', 'EXECUTE')
  and not has_function_privilege('anon', 'public.set_my_gym_status(boolean)', 'EXECUTE')
  and has_function_privilege('authenticated', 'public.set_my_gym_status(boolean)', 'EXECUTE')
  and not has_function_privilege('authenticated', 'public.initialize_gym_status_for_profile()', 'EXECUTE')
  and (
    select prosecdef
    from pg_catalog.pg_proc
    where oid = 'public.get_gym_directory()'::regprocedure
  )
  and (
    select prosecdef
    from pg_catalog.pg_proc
    where oid = 'public.set_my_gym_status(boolean)'::regprocedure
  )
  and (
    select proargnames = array['user_id', 'display_name', 'on_gym']::text[]
    from pg_catalog.pg_proc
    where oid = 'public.get_gym_directory()'::regprocedure
  )
  and pg_catalog.pg_get_function_arguments('public.set_my_gym_status(boolean)'::regprocedure)
    = 'p_is_on_gym boolean',
  'restricted definer functions expose only directory fields and accept no target-user parameter'
);

select extensions.lives_ok(
  $directory_setup$
    do $scenario$
    begin
      update public.platform_settings
        set value = '{"mode":"public"}'::jsonb
        where key = 'registration_mode';

      insert into auth.users (
        id, aud, role, email, encrypted_password, raw_app_meta_data, raw_user_meta_data
      )
      values
        (
          '20000000-0000-4000-8000-000000000001',
          'authenticated',
          'authenticated',
          'gym-on@example.invalid',
          '',
          '{"provider":"email","providers":["email"]}'::jsonb,
          '{"username":"gym_on_member","display_name":"Gym On Member"}'::jsonb
        ),
        (
          '20000000-0000-4000-8000-000000000002',
          'authenticated',
          'authenticated',
          'gym-off@example.invalid',
          '',
          '{"provider":"email","providers":["email"]}'::jsonb,
          '{"username":"gym_off_member","display_name":"Gym Off Member"}'::jsonb
        );

      update public.profiles
        set profile_visibility = 'members'
        where id in (
          '20000000-0000-4000-8000-000000000001',
          '20000000-0000-4000-8000-000000000002'
        );

      update public.gym_status
        set is_on_gym = true
        where user_id = '20000000-0000-4000-8000-000000000001';
    end;
    $scenario$;
  $directory_setup$,
  'test profiles and persistent gym statuses can be created'
);

set local role authenticated;
select pg_catalog.set_config('request.jwt.claim.sub', '20000000-0000-4000-8000-000000000001', true);

select extensions.is(
  (select pg_catalog.count(*) from public.gym_status),
  2::bigint,
  'authenticated members can read the shared status directory'
);

select extensions.is(
  (select display_name from public.get_gym_directory() limit 1),
  'Gym On Member',
  'On Gym members are ordered before Off Gym members'
);

select extensions.is(
  (select pg_catalog.count(*) from public.get_gym_directory() where not on_gym),
  1::bigint,
  'directory returns the registered display name with the stored Off Gym state'
);

select extensions.lives_ok(
  $own_status$ select public.set_my_gym_status(false) $own_status$,
  'a member can switch their own status through the guarded setter'
);

select extensions.is(
  (select is_on_gym from public.gym_status where user_id = '20000000-0000-4000-8000-000000000001'),
  false,
  'the selected status is persisted'
);

reset role;
select pg_catalog.set_config('request.jwt.claim.sub', '', true);
set local role authenticated;

select extensions.throws_ok(
  $unauthenticated_status$ select public.set_my_gym_status(true) $unauthenticated_status$,
  '42501',
  'Authentication is required to update gym status',
  'the status setter rejects calls without an authenticated user'
);

reset role;

select * from extensions.finish();

rollback;
