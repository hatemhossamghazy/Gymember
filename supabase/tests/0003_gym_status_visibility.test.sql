create extension if not exists pgtap with schema extensions;

begin;

select extensions.plan(15);

select extensions.has_table('public', 'gym_status', 'gym status table exists');

select extensions.ok(
  (
    select relrowsecurity and relforcerowsecurity
    from pg_catalog.pg_class
    where oid = 'public.gym_status'::regclass
  ),
  'RLS remains enabled and forced on gym status'
);

select extensions.ok(
  not has_table_privilege('anon', 'public.gym_status', 'SELECT')
  and has_table_privilege('authenticated', 'public.gym_status', 'SELECT')
  and not has_table_privilege('authenticated', 'public.gym_status', 'UPDATE'),
  'only authenticated users can select gym statuses and direct updates remain unavailable'
);

select extensions.ok(
  exists (
    select 1
    from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename = 'gym_status'
      and policyname = 'gym_status_select_visible'
      and qual like '%can_read_gym_status%'
  ),
  'gym status SELECT policy checks profile visibility'
);

select extensions.ok(
  not has_function_privilege('anon', 'public.can_read_gym_status(uuid)', 'EXECUTE')
  and has_function_privilege('authenticated', 'public.can_read_gym_status(uuid)', 'EXECUTE')
  and (
    select prosecdef
    from pg_catalog.pg_proc
    where oid = 'public.can_read_gym_status(uuid)'::regprocedure
  ),
  'the visibility helper is a restricted security definer function'
);

select extensions.ok(
  not has_function_privilege('anon', 'public.get_gym_directory()', 'EXECUTE')
  and has_function_privilege('authenticated', 'public.get_gym_directory()', 'EXECUTE'),
  'only authenticated users can call the directory function'
);

select extensions.lives_ok(
  $visibility_setup$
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
          '30000000-0000-4000-8000-000000000001',
          'authenticated',
          'authenticated',
          'visibility-private@example.invalid',
          '',
          '{"provider":"email","providers":["email"]}'::jsonb,
          '{"username":"visibility_private","display_name":"Visibility Private"}'::jsonb
        ),
        (
          '30000000-0000-4000-8000-000000000002',
          'authenticated',
          'authenticated',
          'visibility-members@example.invalid',
          '',
          '{"provider":"email","providers":["email"]}'::jsonb,
          '{"username":"visibility_members","display_name":"Visibility Members"}'::jsonb
        ),
        (
          '30000000-0000-4000-8000-000000000003',
          'authenticated',
          'authenticated',
          'visibility-groups@example.invalid',
          '',
          '{"provider":"email","providers":["email"]}'::jsonb,
          '{"username":"visibility_groups","display_name":"Visibility Groups"}'::jsonb
        ),
        (
          '30000000-0000-4000-8000-000000000004',
          'authenticated',
          'authenticated',
          'visibility-private-other@example.invalid',
          '',
          '{"provider":"email","providers":["email"]}'::jsonb,
          '{"username":"visibility_private_other","display_name":"Visibility Private Other"}'::jsonb
        );

      update public.profiles
        set profile_visibility = 'members'
        where id = '30000000-0000-4000-8000-000000000002';

      update public.profiles
        set profile_visibility = 'groups'
        where id = '30000000-0000-4000-8000-000000000003';

      update public.gym_status
        set is_on_gym = true
        where user_id in (
          '30000000-0000-4000-8000-000000000001',
          '30000000-0000-4000-8000-000000000003'
        );
    end;
    $scenario$;
  $visibility_setup$,
  'visibility test profiles and statuses can be created'
);

set local role authenticated;
select pg_catalog.set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-000000000001', true);

select extensions.is(
  (select pg_catalog.count(*) from public.gym_status),
  2::bigint,
  'a private member reads only their own status and members-visible statuses'
);

select extensions.is(
  (
    select pg_catalog.array_agg(user_id order by user_id)
    from public.get_gym_directory()
  ),
  array[
    '30000000-0000-4000-8000-000000000001'::uuid,
    '30000000-0000-4000-8000-000000000002'::uuid
  ],
  'the directory excludes other private and group-only profiles'
);

select extensions.lives_ok(
  $foreign_visibility_update$
    do $scenario$
    declare
      v_affected_rows integer;
    begin
      update public.profiles
        set profile_visibility = 'members'
        where id = '30000000-0000-4000-8000-000000000004';
      get diagnostics v_affected_rows = row_count;

      if v_affected_rows <> 0 then
        raise exception 'a member changed another profile visibility';
      end if;
    end;
    $scenario$;
  $foreign_visibility_update$,
  'members cannot change another profile visibility'
);

select extensions.lives_ok(
  $own_visibility_update$
    update public.profiles
    set profile_visibility = 'members'
    where id = '30000000-0000-4000-8000-000000000001'
  $own_visibility_update$,
  'a member can change their own visibility setting'
);

reset role;
select pg_catalog.set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-000000000002', true);
set local role authenticated;

select extensions.is(
  (select pg_catalog.count(*) from public.gym_status),
  2::bigint,
  'members can read their own and other members-visible statuses'
);

select extensions.is(
  (
    select pg_catalog.array_agg(user_id order by user_id)
    from public.get_gym_directory()
  ),
  array[
    '30000000-0000-4000-8000-000000000001'::uuid,
    '30000000-0000-4000-8000-000000000002'::uuid
  ],
  'members see only themselves and profiles shared with all members'
);

reset role;
select pg_catalog.set_config('request.jwt.claim.sub', '30000000-0000-4000-8000-000000000003', true);
set local role authenticated;

select extensions.is(
  (select pg_catalog.count(*) from public.gym_status),
  1::bigint,
  'group-only visibility is private until group access rules exist'
);

select extensions.is(
  (select pg_catalog.count(*) from public.get_gym_directory()),
  1::bigint,
  'group-only profiles are visible only to their owner'
);

reset role;

select * from extensions.finish();

rollback;
