# GYMVERSE — Database Design
**Database:** PostgreSQL (Supabase)  
**Version:** 0.1 planning draft

## 1. Design principles
- UUID primary keys.
- `timestamptz` for timestamps; store user timezone in profile.
- Keep workout plan definitions separate from completed workout history.
- A check-in is one canonical record; group feed entries reference it rather than duplicating photos.
- Use RLS for all user-owned and group-scoped data.
- Store media in private Supabase Storage buckets; database stores object paths, not public URLs.
- Keep biometric templates out of the MVP schema unless and until face verification is approved and implemented.

## 2. Main entities and relationships
- `profiles` 1—1 `auth.users`
- `profiles` 1—many `workout_plans`
- `workout_plans` 1—many `plan_days`
- `plan_days` 1—many `plan_exercises`
- `exercises` 1—many `plan_exercises`
- `profiles` 1—many `workout_sessions`
- `workout_sessions` 1—many `session_exercises`
- `session_exercises` 1—many `workout_sets`
- `profiles` many—many `groups` through `group_members`
- `groups` 1—many `group_invites`
- `profiles` 1—many `attendance_checkins`
- `groups` many—many `attendance_checkins` through `checkin_group_shares`
- `groups` 1—many `group_posts`
- `group_posts` 1—many `post_comments` and `post_reactions`
- `profiles` 1—many `user_achievements`, `xp_events`, and `notifications`

## 3. Tables

### `profiles`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | References `auth.users(id)` |
| username | text unique | Lowercase normalized |
| display_name | text | Required |
| avatar_path | text nullable | Private/public policy to be decided |
| bio | text nullable | |
| timezone | text | IANA timezone, e.g. Africa/Cairo |
| weight_unit | text | `kg` or `lb` |
| gym_name | text nullable | User's usual gym label |
| gym_latitude | numeric nullable | Optional; never shown publicly |
| gym_longitude | numeric nullable | Optional; never shown publicly |
| profile_visibility | text | `private`, `groups`, `members` |
| created_at | timestamptz | |
| updated_at | timestamptz | |

### `platform_settings`
| Column | Type | Notes |
|---|---|---|
| key | text PK | e.g. `registration_mode` |
| value | jsonb | `{"mode":"invite_only"}` |
| updated_at | timestamptz | Admin only |

### `invitation_codes`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| code_hash | text unique | Never store raw code |
| created_by | uuid FK profiles | Admin |
| max_uses | int nullable | Null = unlimited |
| uses_count | int | Default 0 |
| expires_at | timestamptz nullable | |
| revoked_at | timestamptz nullable | |
| created_at | timestamptz | |

### `exercises`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| owner_id | uuid FK profiles nullable | Null for platform library |
| name | text | |
| primary_muscle | text | |
| secondary_muscles | text[] | |
| equipment | text nullable | |
| instructions | text nullable | |
| media_path | text nullable | |
| visibility | text | `platform`, `private`, `group` |
| created_at | timestamptz | |

### `workout_plans`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK profiles | Owner |
| name | text | |
| description | text nullable | |
| source_template | text nullable | e.g. `PPL` |
| status | text | `active`, `archived`, `draft` |
| version | int | Increment on edits |
| created_at | timestamptz | |
| updated_at | timestamptz | |

### `plan_days`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| plan_id | uuid FK workout_plans | |
| name | text | e.g. Push A |
| day_order | int | |
| day_type | text | `workout`, `rest` |
| notes | text nullable | |

### `plan_exercises`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| plan_day_id | uuid FK plan_days | |
| exercise_id | uuid FK exercises | |
| exercise_order | int | |
| target_sets | int | |
| rep_min | int nullable | |
| rep_max | int nullable | |
| rest_seconds | int nullable | |
| notes | text nullable | |

### `workout_sessions`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK profiles | Owner |
| plan_id | uuid FK workout_plans nullable | Null for free workout |
| plan_version | int nullable | Snapshot of plan version used |
| plan_day_name_snapshot | text nullable | Preserve historical label |
| status | text | `draft`, `completed`, `discarded` |
| started_at | timestamptz | |
| completed_at | timestamptz nullable | |
| duration_seconds | int nullable | |
| notes | text nullable | |
| created_at | timestamptz | |

### `session_exercises`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| session_id | uuid FK workout_sessions | |
| exercise_id | uuid FK exercises nullable | |
| exercise_name_snapshot | text | Preserve name if library entry changes |
| exercise_order | int | |
| status | text | `completed`, `skipped`, `substituted` |
| notes | text nullable | |

### `workout_sets`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| session_exercise_id | uuid FK session_exercises | |
| set_number | int | |
| weight_value | numeric(8,2) nullable | |
| weight_unit | text | `kg`, `lb` |
| reps | int | |
| rpe | numeric(3,1) nullable | |
| is_warmup | boolean | Default false |
| notes | text nullable | |

### `groups`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| name | text | |
| description | text nullable | |
| avatar_path | text nullable | |
| created_by | uuid FK profiles | |
| visibility | text | `invite_only`, `unlisted` |
| created_at | timestamptz | |

### `group_members`
| Column | Type | Notes |
|---|---|---|
| group_id | uuid FK groups | Composite PK |
| user_id | uuid FK profiles | Composite PK |
| role | text | `member`, `admin` |
| status | text | `active`, `left`, `removed`, `pending` |
| joined_at | timestamptz | |

### `group_invites`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| group_id | uuid FK groups | |
| token_hash | text unique | |
| created_by | uuid FK profiles | |
| max_uses | int nullable | |
| uses_count | int | |
| expires_at | timestamptz nullable | |
| revoked_at | timestamptz nullable | |
| created_at | timestamptz | |

### `attendance_checkins`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK profiles | |
| image_path | text | Private storage object path |
| checked_in_at | timestamptz | |
| timezone | text | User timezone at check-in |
| gym_label | text nullable | |
| latitude | numeric nullable | Optional; private |
| longitude | numeric nullable | Optional; private |
| status | text | `submitted`, `accepted`, `rejected`, `deleted` |
| identity_status | text | `not_checked`, `verified`, `failed` |
| liveness_status | text | `not_checked`, `passed`, `failed` |
| verification_method | text | `manual`, `face`, `face_liveness` |
| created_at | timestamptz | |

### `checkin_group_shares`
| Column | Type | Notes |
|---|---|---|
| checkin_id | uuid FK attendance_checkins | Composite PK |
| group_id | uuid FK groups | Composite PK |
| shared_at | timestamptz | |

### `group_posts`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| group_id | uuid FK groups | |
| author_id | uuid FK profiles | |
| checkin_id | uuid FK attendance_checkins nullable | Optional linked check-in |
| body | text nullable | |
| post_type | text | `checkin`, `text`, `challenge` |
| created_at | timestamptz | |
| deleted_at | timestamptz nullable | Soft delete/moderation |

### `post_comments`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| post_id | uuid FK group_posts | |
| author_id | uuid FK profiles | |
| body | text | |
| created_at | timestamptz | |

### `post_reactions`
| Column | Type | Notes |
|---|---|---|
| post_id | uuid FK group_posts | Composite PK |
| user_id | uuid FK profiles | Composite PK |
| reaction | text | e.g. `like`, `fire`, `muscle` |
| created_at | timestamptz | |

### `challenges`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| group_id | uuid FK groups | |
| created_by | uuid FK profiles | |
| title | text | |
| description | text nullable | |
| metric | text | `attendance`, `workouts`, `streak` |
| target_value | numeric | |
| starts_at | timestamptz | |
| ends_at | timestamptz | |
| status | text | `draft`, `active`, `completed` |

### `achievements`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| code | text unique | Stable identifier |
| name | text | |
| description | text | |
| icon | text nullable | |
| criteria | jsonb | Server-evaluated rule |

### `user_achievements`
| Column | Type | Notes |
|---|---|---|
| user_id | uuid FK profiles | Composite PK |
| achievement_id | uuid FK achievements | Composite PK |
| earned_at | timestamptz | |
| metadata | jsonb | |

### `xp_events`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK profiles | |
| event_key | text unique | Idempotency key |
| event_type | text | |
| points | int | |
| source_id | uuid nullable | Session/check-in/etc. |
| created_at | timestamptz | |

### `notifications`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK profiles | Recipient |
| type | text | |
| payload | jsonb | Avoid sensitive details |
| read_at | timestamptz nullable | |
| created_at | timestamptz | |

### `audit_logs`
| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| actor_id | uuid nullable | |
| action | text | |
| target_type | text | |
| target_id | uuid nullable | |
| metadata | jsonb | No secrets/biometric values |
| created_at | timestamptz | |

## 4. Future biometric tables — do not implement in MVP
Only after explicit product, security, privacy, and legal review:

### `face_enrollments`
- `user_id` PK/FK
- `encrypted_embedding` bytea or encrypted object reference
- `model_name`, `model_version`
- `consented_at`, `created_at`, `revoked_at`
- Store no raw enrollment image unless strictly necessary.
- Encryption keys must not live in the same database.

### `face_verification_events`
- `id`, `user_id`, `checkin_id`
- `result`, `similarity_score` (restricted), `liveness_result`
- `model_name`, `model_version`, `created_at`
- Do not expose scores/embeddings in normal client queries.

## 5. Indexes and constraints
- Unique index on `lower(username)`.
- Index `workout_sessions(user_id, started_at desc)`.
- Index `workout_sessions(user_id, status, completed_at)`.
- Index `attendance_checkins(user_id, checked_in_at desc)`.
- Unique partial index to enforce one accepted attendance credit per user per local day only if business rules and timezone handling are implemented safely; otherwise enforce in a transaction/RPC.
- Index `group_members(user_id, status)` and `group_members(group_id, status)`.
- Index `group_posts(group_id, created_at desc)`.
- Index `checkin_group_shares(group_id, shared_at desc)`.
- Index `workout_sets(session_exercise_id, set_number)`.
- Check constraints for non-negative reps/weights and valid statuses.
- Use transactions/RPCs for invitation consumption, check-in acceptance, XP awarding, and leaderboard-affecting events.

## 6. RLS policy intent
- `profiles`: member can update only own profile; group members can read limited profile fields for fellow members.
- `workout_plans`, `plan_days`, `plan_exercises`: owner-only.
- `workout_sessions`, `session_exercises`, `workout_sets`: owner-only by default.
- `groups`: visible to active members; creation restricted to authenticated users.
- `group_members`: members can see roster for their groups; only admins can manage membership, except self-leave.
- `attendance_checkins`: owner can read/manage own; group members can see only check-ins explicitly shared with their group and only approved public fields.
- `group_posts`, comments, reactions: active group members only.
- `invitation_codes`, `platform_settings`, `audit_logs`: admin/service role only.
- Never trust a client-provided `user_id` for ownership; derive it from `auth.uid()`.

## 7. Important modeling decisions
- Historical workout records store exercise-name snapshots and plan version so later plan edits do not rewrite history.
- Weekly/monthly progress should be calculated from source records; materialized views/cache can be added later.
- Group feed posts reference one attendance record; sharing to three groups creates three share/post relationships, not three attendance records.
- Leaderboards must define timezone, period boundaries, tie handling, and anti-abuse rules before implementation.
