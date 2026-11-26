create extension if not exists pgtap with schema extensions;

begin;

select extensions.plan(16);

select extensions.has_table('public', 'profiles', 'profiles table exists');
select extensions.has_table('public', 'platform_settings', 'platform_settings table exists');
select extensions.has_table('public', 'invitation_codes', 'invitation_codes table exists');
select extensions.has_table('public', 'platform_admins', 'platform_admins table exists');

select extensions.ok(
  (
    select pg_catalog.bool_and(relrowsecurity and relforcerowsecurity)
    from pg_catalog.pg_class
    where oid in (
      'public.profiles'::regclass,
      'public.platform_settings'::regclass,
      'public.invitation_codes'::regclass,
      'public.platform_admins'::regclass
    )
  ),
  'RLS is enabled and forced on all foundation tables'
);

select extensions.ok(
  not has_table_privilege('anon', 'public.profiles', 'SELECT')
  and not has_table_privilege('authenticated', 'public.platform_admins', 'INSERT')
  and not has_table_privilege('authenticated', 'public.invitation_codes', 'SELECT')
  and not has_table_privilege('authenticated', 'public.invitation_codes', 'INSERT'),
  'client roles cannot read invites or grant platform-admin access'
);

select extensions.ok(
  not has_function_privilege('anon', 'public.is_platform_admin()', 'EXECUTE')
  and has_function_privilege('authenticated', 'public.is_platform_admin()', 'EXECUTE')
  and not has_function_privilege('authenticated', 'public.consume_invitation_before_auth_user_insert()', 'EXECUTE')
  and not has_function_privilege('authenticated', 'public.create_profile_after_auth_user_insert()', 'EXECUTE'),
  'privileged helpers are not directly executable by client roles'
);

select extensions.lives_ok(
  $valid_signup$
    do $scenario$
    declare
      v_user_id constant uuid := '10000000-0000-4000-8000-000000000001';
      v_code_hash constant text := pg_catalog.repeat('a', 64);
      v_updated_at_before timestamptz;
      v_updated_at_after timestamptz;
    begin
      insert into public.invitation_codes (code_hash, max_uses)
      values (v_code_hash, 1);

      insert into auth.users (
        id,
        aud,
        role,
        email,
        encrypted_password,
        raw_app_meta_data,
        raw_user_meta_data
      )
      values (
        v_user_id,
        'authenticated',
        'authenticated',
        'foundation-invited@example.invalid',
        '',
        '{"provider":"email","providers":["email"]}'::jsonb,
        jsonb_build_object(
          'username', 'foundation_invited',
          'display_name', 'Foundation Invited',
          'gymverse_invite_code_hash', v_code_hash
        )
      );

      select updated_at
        into v_updated_at_before
        from public.profiles
        where id = v_user_id;

      perform pg_catalog.pg_sleep(0.01);

      update public.profiles
        set bio = 'updated by foundation test'
        where id = v_user_id;

      select updated_at
        into v_updated_at_after
        from public.profiles
        where id = v_user_id;

      if v_updated_at_after <= v_updated_at_before then
        raise exception 'updated_at did not advance';
      end if;
    end;
    $scenario$;
  $valid_signup$,
  'valid invite signup creates a profile and updates timestamps'
);

select extensions.is(
  (select uses_count from public.invitation_codes where code_hash = pg_catalog.repeat('a', 64)),
  1,
  'a successful signup consumes one invitation use'
);

select extensions.ok(
  exists (
    select 1
    from public.profiles
    where id = '10000000-0000-4000-8000-000000000001'
      and username = 'foundation_invited'
      and display_name = 'Foundation Invited'
  ),
  'the auth trigger creates the matching profile'
);

select extensions.ok(
  not (
    select raw_user_meta_data ? 'gymverse_invite_code_hash'
    from auth.users
    where id = '10000000-0000-4000-8000-000000000001'
  ),
  'the invitation hash is removed from persisted auth metadata'
);

select extensions.lives_ok(
  $rejection_and_public_mode$
    do $scenario$
    declare
      v_was_rejected boolean;
      v_duplicate_code_hash constant text := pg_catalog.repeat('b', 64);
    begin
      v_was_rejected := false;
      begin
        insert into auth.users (
          id, aud, role, email, encrypted_password, raw_app_meta_data, raw_user_meta_data
        )
        values (
          '10000000-0000-4000-8000-000000000002',
          'authenticated',
          'authenticated',
          'foundation-invalid@example.invalid',
          '',
          '{"provider":"email","providers":["email"]}'::jsonb,
          jsonb_build_object(
            'username', 'foundation_invalid',
            'display_name', 'Foundation Invalid',
            'gymverse_invite_code_hash', pg_catalog.repeat('c', 64)
          )
        );
      exception
        when sqlstate 'P0001' then
          v_was_rejected := true;
      end;

      if not v_was_rejected
        or exists (select 1 from auth.users where id = '10000000-0000-4000-8000-000000000002') then
        raise exception 'invalid invitation was accepted';
      end if;

      v_was_rejected := false;
      begin
        insert into auth.users (
          id, aud, role, email, encrypted_password, raw_app_meta_data, raw_user_meta_data
        )
        values (
          '10000000-0000-4000-8000-000000000002',
          'authenticated',
          'authenticated',
          'foundation-invalid@example.invalid',
          '',
          '{"provider":"email","providers":["email"]}'::jsonb,
          jsonb_build_object(
            'username', 'foundation_exhausted',
            'display_name', 'Foundation Exhausted',
            'gymverse_invite_code_hash', pg_catalog.repeat('a', 64)
          )
        );
      exception
        when sqlstate 'P0001' then
          v_was_rejected := true;
      end;

      if not v_was_rejected
        or (select uses_count from public.invitation_codes where code_hash = pg_catalog.repeat('a', 64)) <> 1 then
        raise exception 'an exhausted invitation was accepted or its counter changed';
      end if;

      insert into public.invitation_codes (code_hash, max_uses)
      values (v_duplicate_code_hash, 1);

      v_was_rejected := false;
      begin
        insert into auth.users (
          id, aud, role, email, encrypted_password, raw_app_meta_data, raw_user_meta_data
        )
        values (
          '10000000-0000-4000-8000-000000000003',
          'authenticated',
          'authenticated',
          'foundation-duplicate@example.invalid',
          '',
          '{"provider":"email","providers":["email"]}'::jsonb,
          jsonb_build_object(
            'username', 'foundation_invited',
            'display_name', 'Duplicate Profile',
            'gymverse_invite_code_hash', v_duplicate_code_hash
          )
        );
      exception
        when unique_violation then
          v_was_rejected := true;
      end;

      if not v_was_rejected
        or exists (select 1 from auth.users where id = '10000000-0000-4000-8000-000000000003')
        or (select uses_count from public.invitation_codes where code_hash = v_duplicate_code_hash) <> 0 then
        raise exception 'profile failure did not roll back invite consumption';
      end if;

      update public.platform_settings
        set value = '{"mode":"public"}'::jsonb
        where key = 'registration_mode';

      insert into auth.users (
        id, aud, role, email, encrypted_password, raw_app_meta_data, raw_user_meta_data
      )
      values (
        '10000000-0000-4000-8000-000000000004',
        'authenticated',
        'authenticated',
        'foundation-public@example.invalid',
        '',
        '{"provider":"email","providers":["email"]}'::jsonb,
        jsonb_build_object('username', 'foundation_public', 'display_name', 'Foundation Public')
      );
    end;
    $scenario$;
  $rejection_and_public_mode$,
  'invalid, exhausted, and profile-failing signups roll back; public mode remains configurable'
);

select extensions.ok(
  exists (
    select 1
    from public.profiles
    where id = '10000000-0000-4000-8000-000000000004'
      and username = 'foundation_public'
  ),
  'configured public registration still creates profiles'
);

set local role authenticated;
select pg_catalog.set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);

select extensions.is(
  (select pg_catalog.count(*) from public.profiles),
  1::bigint,
  'a member can read only their own profile'
);

select extensions.is(
  (select pg_catalog.count(*) from public.platform_settings),
  0::bigint,
  'a non-admin cannot read platform settings'
);

select extensions.lives_ok(
  $rls$
    do $scenario$
    declare
      v_affected_rows integer;
      v_insert_was_denied boolean := false;
    begin
      update public.profiles
        set bio = 'unauthorized update'
        where id = '10000000-0000-4000-8000-000000000004';
      get diagnostics v_affected_rows = row_count;

      if v_affected_rows <> 0 then
        raise exception 'another profile was updated';
      end if;

      begin
        insert into public.platform_admins (user_id)
        values ('10000000-0000-4000-8000-000000000001');
      exception
        when insufficient_privilege then
          v_insert_was_denied := true;
      end;

      if not v_insert_was_denied then
        raise exception 'platform-admin self-grant succeeded';
      end if;
    end;
    $scenario$;
  $rls$,
  'RLS blocks cross-profile updates and platform-admin self-grants'
);

reset role;

select * from extensions.finish();

rollback;
