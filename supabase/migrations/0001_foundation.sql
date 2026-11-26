begin;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  display_name text not null,
  avatar_path text,
  bio text,
  timezone text not null default 'UTC',
  weight_unit text not null default 'kg',
  gym_name text,
  gym_latitude numeric,
  gym_longitude numeric,
  profile_visibility text not null default 'private',
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint profiles_username_format check (username ~ '^[a-z0-9_]+$'),
  constraint profiles_display_name_not_empty check (pg_catalog.length(pg_catalog.btrim(display_name)) > 0),
  constraint profiles_weight_unit_valid check (weight_unit in ('kg', 'lb')),
  constraint profiles_visibility_valid check (profile_visibility in ('private', 'groups', 'members')),
  constraint profiles_gym_coordinates_paired check ((gym_latitude is null) = (gym_longitude is null)),
  constraint profiles_gym_latitude_valid check (gym_latitude between -90 and 90),
  constraint profiles_gym_longitude_valid check (gym_longitude between -180 and 180)
);

create unique index profiles_username_lower_idx
  on public.profiles (pg_catalog.lower(username));

create table public.platform_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default pg_catalog.now(),
  constraint platform_settings_key_not_empty check (pg_catalog.length(pg_catalog.btrim(key)) > 0),
  constraint platform_settings_registration_mode_valid check (
    key <> 'registration_mode'
    or (
      pg_catalog.jsonb_typeof(value) = 'object'
      and value ->> 'mode' in ('invite_only', 'public')
    )
  )
);

insert into public.platform_settings (key, value)
values ('registration_mode', '{"mode":"invite_only"}'::jsonb);

create table public.invitation_codes (
  id uuid primary key default pg_catalog.gen_random_uuid(),
  code_hash text not null unique,
  created_by uuid references public.profiles (id) on delete set null,
  max_uses integer,
  uses_count integer not null default 0,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default pg_catalog.now(),
  constraint invitation_codes_hash_format check (code_hash ~ '^[0-9a-f]{64}$'),
  constraint invitation_codes_max_uses_positive check (max_uses is null or max_uses > 0),
  constraint invitation_codes_uses_non_negative check (uses_count >= 0),
  constraint invitation_codes_uses_within_limit check (max_uses is null or uses_count <= max_uses)
);

create table public.platform_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default pg_catalog.now()
);

create index invitation_codes_created_by_idx
  on public.invitation_codes (created_by)
  where created_by is not null;

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $function$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$function$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row
execute function public.set_updated_at();

create trigger platform_settings_set_updated_at
before update on public.platform_settings
for each row
execute function public.set_updated_at();

create function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.platform_admins as admins
    where admins.user_id = (select auth.uid())
  );
$function$;

comment on function public.is_platform_admin() is
  'Checks the current authenticated user against protected platform_admins membership.';

alter function public.is_platform_admin() owner to postgres;
revoke all on function public.is_platform_admin() from public, anon, authenticated, service_role;
grant execute on function public.is_platform_admin() to authenticated;

create function public.consume_invitation_before_auth_user_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_registration_mode text;
  v_code_hash text;
begin
  select settings.value ->> 'mode'
    into v_registration_mode
    from public.platform_settings as settings
    where settings.key = 'registration_mode';

  if v_registration_mode is null
    or v_registration_mode not in ('invite_only', 'public') then
    raise exception using
      errcode = '55000',
      message = 'Registration mode is not configured';
  end if;

  if v_registration_mode = 'invite_only' then
    v_code_hash := new.raw_user_meta_data ->> 'gymverse_invite_code_hash';

    if v_code_hash is null or v_code_hash !~ '^[0-9a-f]{64}$' then
      raise exception using
        errcode = 'P0001',
        message = 'Invalid or expired invitation code';
    end if;

    update public.invitation_codes as invitations
      set uses_count = invitations.uses_count + 1
      where invitations.code_hash = v_code_hash
        and invitations.revoked_at is null
        and (invitations.expires_at is null or invitations.expires_at > pg_catalog.clock_timestamp())
        and (invitations.max_uses is null or invitations.uses_count < invitations.max_uses);

    if not found then
      raise exception using
        errcode = 'P0001',
        message = 'Invalid or expired invitation code';
    end if;
  end if;

  new.raw_user_meta_data :=
    coalesce(new.raw_user_meta_data, '{}'::jsonb) - 'gymverse_invite_code_hash';
  return new;
end;
$function$;

comment on function public.consume_invitation_before_auth_user_insert() is
  'Atomically consumes a server-HMACed invitation before an auth user is inserted.';

alter function public.consume_invitation_before_auth_user_insert() owner to postgres;
revoke all on function public.consume_invitation_before_auth_user_insert()
  from public, anon, authenticated, service_role;

create function public.create_profile_after_auth_user_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_username text;
  v_display_name text;
begin
  v_username := new.raw_user_meta_data ->> 'username';
  v_display_name := new.raw_user_meta_data ->> 'display_name';

  if v_username is null
    or v_display_name is null
    or pg_catalog.length(pg_catalog.btrim(v_display_name)) = 0 then
    raise exception using
      errcode = '23514',
      message = 'Required profile metadata is missing';
  end if;

  insert into public.profiles (id, username, display_name)
  values (new.id, v_username, v_display_name);

  return new;
end;
$function$;

comment on function public.create_profile_after_auth_user_insert() is
  'Creates the profile in the auth.users insertion transaction; metadata never grants roles.';

alter function public.create_profile_after_auth_user_insert() owner to postgres;
revoke all on function public.create_profile_after_auth_user_insert()
  from public, anon, authenticated, service_role;

create trigger gymverse_consume_invitation_before_user_insert
before insert on auth.users
for each row
execute function public.consume_invitation_before_auth_user_insert();

create trigger gymverse_create_profile_after_user_insert
after insert on auth.users
for each row
execute function public.create_profile_after_auth_user_insert();

alter table public.profiles enable row level security;
alter table public.profiles force row level security;
alter table public.platform_settings enable row level security;
alter table public.platform_settings force row level security;
alter table public.invitation_codes enable row level security;
alter table public.invitation_codes force row level security;
alter table public.platform_admins enable row level security;
alter table public.platform_admins force row level security;

revoke all on table public.profiles, public.platform_settings,
  public.invitation_codes, public.platform_admins
  from public, anon, authenticated;

grant select on table public.profiles to authenticated;
grant update (
  username,
  display_name,
  avatar_path,
  bio,
  timezone,
  weight_unit,
  gym_name,
  gym_latitude,
  gym_longitude,
  profile_visibility
) on table public.profiles to authenticated;

create policy profiles_select_own
  on public.profiles
  for select
  to authenticated
  using (id = (select auth.uid()));

create policy profiles_update_own
  on public.profiles
  for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

grant select, insert, update on table public.platform_settings to authenticated;

create policy platform_settings_select_admin
  on public.platform_settings
  for select
  to authenticated
  using ((select public.is_platform_admin()));

create policy platform_settings_insert_admin
  on public.platform_settings
  for insert
  to authenticated
  with check ((select public.is_platform_admin()));

create policy platform_settings_update_admin
  on public.platform_settings
  for update
  to authenticated
  using ((select public.is_platform_admin()))
  with check ((select public.is_platform_admin()));

grant all on table public.profiles to service_role;
grant select, insert, update on table public.platform_settings to service_role;
grant select, insert, update on table public.invitation_codes to service_role;
grant select, insert, delete on table public.platform_admins to service_role;

commit;
