# Gymverse

Gymverse is a personal fitness and workout tracking PWA. Workout plans, custom exercises and plans, active and completed sessions, exercise history, progress, and JSON backups are kept in the current browser. No account or network connection is required for workout features.

## Development

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local`. Supabase variables are optional and used only by the shared member directory and gym-status feature.
3. Run `npm run dev`. The pre-dev script exports the exercise catalog and predefined plan JSON to `public/data/`.

## Static production export

- `npm run build` generates the deployable static site in `out/`.
- `npm start` serves the generated `out/` directory locally for preview.
- Deploy the contents of `out/` to a static host that serves directory `index.html` files and supports HTTPS. Do not deploy the removed registration API or use Supabase for workout data.
- The PWA service worker caches the application shell, generated catalog/plan JSON, static route payloads, and pages/assets as they are visited. The app includes an offline fallback.
- On iPhone, open the HTTPS site in Safari and use **Share → Add to Home Screen**. Android Chrome and supported desktop browsers offer their normal install action after the first visit.

## Local data and backup

Custom exercises and plans, the selected active plan (`gymverse.active-workout-plan-id`), active workouts, and the most recent 50 completed sessions use `gymverse.*` Local Storage keys. The Workouts page starts with no active plan until one is selected; the selection is restored when the app is reopened. The Overview schedule and Last Workout summary, and the Workouts page Next Workout, are derived from that plan and completed-session history. Existing plan/session keys and formats remain unchanged. Progress and exercise history are calculated from completed sessions; they are not duplicated in separate storage records. The existing migration is preserved but is not used by workout functionality.

Use the **Progress → Backup or restore** controls to export or import a versioned JSON backup. Import explicitly replaces the local workout data and validates data before writing. Backups made before custom exercise support retain any custom exercises already stored in the browser. Keep exported files private.

Local Storage is retained to preserve backward compatibility with existing user data. The current bounded session history and custom plan payloads fit the app's local-first storage model; IndexedDB can be considered if a future version removes the session limit or stores larger media.

## Online at the Gym

The shared member directory reads registered profile display names and saved gym statuses from Supabase. Apply these migrations in order:

1. `supabase/migrations/0001_foundation.sql`
2. `supabase/migrations/0002_online_at_the_gym.sql`
3. `supabase/migrations/0003_gym_status_visibility.sql`

Configure these public environment variables:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

For the static export, provide these values when building the app. The second migration adds the status table to Supabase's `supabase_realtime` publication; Realtime must be enabled for the project.

The feature uses Supabase Auth sessions, the `gym_status` table, and Realtime database changes. Status remains saved when a user closes the app; On Gym members appear before Off Gym members. Members can choose **Private** or **All members** profile visibility. Private profiles and their gym status are visible only to their owner; the directory RPC, table RLS, and Realtime row access enforce this choice. The default is private. The legacy `groups` visibility value is treated as private until group access rules exist. Selecting **All members** shares the registered name and gym status with authenticated Gymverse members.

### Authentication setup

The app provides email/password signup, login, logout, persistent Supabase sessions, and a static email-confirmation callback. Signup stores the submitted full name as `profiles.display_name`. The existing `auth.users` trigger creates exactly one profile using the Auth user ID and also initializes the gym status; the app does not insert a second profile. A generated internal username satisfies the existing required/unique `profiles.username` column, so users are not asked to choose a separate display name or username.

The database intentionally defaults to invitation-only registration. This app's signup form uses the four requested fields and does not submit invitation hashes. To enable the chosen public-signup behavior, an administrator must run this once in the Supabase SQL Editor:

```sql
update public.platform_settings
set value = '{"mode":"public"}'::jsonb
where key = 'registration_mode';
```

Until that setting is changed, Supabase will reject new signup requests; existing users can still sign in. The foundation migration is not changed by this setup step.

In Supabase Authentication settings:

- Keep the Email provider and signups enabled; anonymous sign-ins should remain disabled.
- The local `supabase/config.toml` has email confirmation disabled for development. The UI also supports confirmation-enabled projects; for production, enable email confirmations and configure SMTP to verify email ownership.
- Set the minimum password length to 8 characters to match the signup form and local config.
- Set the local Site URL to `http://127.0.0.1:3000`. Add these local redirect URLs: `http://127.0.0.1:3000/auth/callback/`, `http://localhost:3000/auth/callback/`, and `http://192.168.1.8:3000/auth/callback/`.
- Browser sessions are origin-scoped. Sign in once at each address; after that, Supabase restores the session for that same origin. If testing against hosted Supabase with email confirmation enabled, add the LAN callback URL to that project's Auth redirect allow-list manually.
- For production, set the Site URL to the deployed HTTPS origin and add `https://<your-domain>/auth/callback/` to the redirect allow-list. Substitute your actual deployment hostname; it is not known to this workspace.
- If email confirmations are enabled, ensure the confirmation email template returns through the allowed callback URL. The client requests `${window.location.origin}/auth/callback/`.

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `.env.local` for development and in the deployment build environment for production. Because this app is statically exported, public values are embedded at build time; rebuild after changing them. Do not expose `SUPABASE_SERVICE_ROLE_KEY` or `INVITE_CODE_PEPPER` to the browser. No service-role key is needed for this client-side Auth flow.

Registration and the shared directory require Supabase configuration and the public registration setting. Local workouts, plans, progress, and history remain usable without an account and continue to use Local Storage only.

Workout plans, sessions, exercises, weights, reps, progress, and history continue to use Local Storage only. This feature does not use Supabase for workout data or require a service-role key in the browser.

## Validation

- `npm run lint`
- `npm run typecheck`
- `npm run build`
