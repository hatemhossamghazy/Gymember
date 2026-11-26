# GYMVERSE — System Architecture
**Version:** 0.1 planning draft

## 1. Recommended stack
| Layer | Choice | Responsibility |
|---|---|---|
| Web app | Next.js App Router + TypeScript | UI, routing, server-side operations |
| UI | Tailwind CSS + shadcn/ui | Responsive design system |
| Database | Supabase PostgreSQL | Relational data |
| Authentication | Supabase Auth | Sign-up, sign-in, password reset |
| Authorization | PostgreSQL RLS | Data access enforcement |
| Media | Supabase Storage | Avatars and check-in images |
| Charts | Recharts | Progress visualizations |
| Validation | Zod | Shared input schemas |
| Forms | React Hook Form | Form state and validation |
| Testing | Vitest + Playwright | Unit, integration, end-to-end tests |
| Hosting | Vercel | Web deployment |
| Future CV service | Python + FastAPI | Face/liveness verification API |

## 2. High-level architecture
```text
Browser / Mobile Web
       |
       v
Next.js UI (App Router)
       |
       +---- Server Actions / Route Handlers
       |             |
       |             v
       |       Supabase Auth + PostgreSQL
       |             |
       |             +---- RLS policies
       |             +---- SQL functions / transactions
       |
       +---- Supabase Storage (private media buckets)
       |
       +---- Realtime (optional feed updates)

Future only:
Next.js Check-in Flow
       |
       v
FastAPI Verification Service
       |
       +---- Face match model
       +---- Liveness / anti-spoof model
       +---- Restricted verification result
```

## 3. Application modules
- `auth`: invitation validation, registration, sessions.
- `profiles`: profile and privacy preferences.
- `exercises`: platform and custom exercise catalog.
- `workouts`: plans, days, planned exercises, templates.
- `sessions`: workout execution, sets, history.
- `progress`: summaries, charts, personal records.
- `groups`: membership, invitations, admin controls.
- `feed`: group posts, check-in shares, comments, reactions.
- `attendance`: selfie upload, check-in lifecycle, duplicate prevention.
- `leaderboards`: monthly aggregation and rank calculation.
- `achievements`: rule evaluation and XP events.
- `admin`: invitation management, moderation, audit logs.

Each module should own its schemas, server operations, and tests. Avoid putting all logic in one giant component or route.

## 4. Suggested project structure
```text
gymverse/
├── app/
│   ├── (auth)/
│   │   ├── login/
│   │   └── register/
│   ├── (dashboard)/
│   │   ├── home/
│   │   ├── workout/
│   │   ├── workout-builder/
│   │   ├── progress/
│   │   ├── attendance/
│   │   ├── groups/
│   │   ├── leaderboard/
│   │   ├── achievements/
│   │   └── profile/
│   ├── admin/
│   └── api/
├── components/
│   ├── ui/
│   ├── layout/
│   ├── workout/
│   ├── progress/
│   ├── social/
│   └── attendance/
├── features/
│   ├── auth/
│   ├── profiles/
│   ├── exercises/
│   ├── workouts/
│   ├── sessions/
│   ├── progress/
│   ├── groups/
│   ├── feed/
│   ├── attendance/
│   ├── leaderboards/
│   └── achievements/
├── lib/
│   ├── supabase/
│   ├── validation/
│   ├── permissions/
│   ├── dates/
│   └── utils/
├── supabase/
│   ├── migrations/
│   └── seed.sql
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── docs/
├── public/
├── .env.example
├── CLAUDE.md
├── package.json
└── README.md
```

## 5. Key workflows

### 5.1 Invitation registration
1. User submits email, password, username, and invitation code.
2. Server validates registration mode and invitation code.
3. Server consumes one invitation use atomically (transaction/RPC).
4. Supabase Auth creates the account.
5. Profile row is created.
6. User is redirected to onboarding.

Do not validate invitation codes only in client-side JavaScript.

### 5.2 Create and complete workout
1. User selects active plan/day or starts a free session.
2. Server creates a `workout_sessions` row.
3. Client records sets locally as they are entered.
4. Save operations validate ownership and payload.
5. Complete action writes final status and completion timestamp.
6. Server-side event processing updates summaries, PRs, achievements, and XP idempotently.

### 5.3 Gym check-in
1. User opens check-in and grants camera permission.
2. Capture selfie and upload to a private storage bucket.
3. Create check-in row with `submitted` status.
4. MVP: apply basic validation and mark as accepted according to configured policy; do not claim face identity verification.
5. User chooses target groups or uses explicit share-to-all setting.
6. Create group feed entries referencing the canonical check-in.
7. Update eligible attendance metrics and achievements once.
8. Later CV integration can set identity/liveness statuses without changing the attendance data model.

### 5.4 Group membership
- User creates group; creator becomes admin.
- Invite links/codes are generated with expiry and usage limits.
- Joining is performed by a server operation that validates invite and inserts membership.
- Membership status is checked before any group-scoped read/write.

### 5.5 Leaderboard calculation
- Define a period using the member's or group’s configured timezone.
- Query accepted attendance and completed workout sessions.
- Calculate each metric server-side.
- Return ordered rows plus the current user's rank.
- Do not calculate authoritative ranks in the browser.
- Cache monthly results only after correctness is established.

## 6. Security and privacy architecture
- Enable RLS on every exposed table.
- Use least-privilege policies and deny-by-default.
- Keep service-role keys server-only.
- Private storage buckets for check-in images; use short-lived signed URLs.
- Separate public profile fields from private account fields.
- Do not expose exact GPS coordinates in feeds or leaderboards.
- Add rate limiting and abuse controls.
- Log security-relevant admin actions.
- Provide account deletion and media deletion flows.
- Face recognition is not part of MVP. If later introduced, require explicit opt-in, documented retention/deletion, encryption, model evaluation, anti-spoof testing, and a manual alternative.
- A face match only verifies a claimed identity; it does not prove the user is inside a gym. GPS, QR, or other signals are separate and imperfect.

## 7. Development phases
### Phase 0 — Planning
- Confirm product decisions.
- Finalize ERD and RLS matrix.
- Create repository and design system.

### Phase 1 — Foundation
- Next.js setup, TypeScript, Tailwind, shadcn/ui.
- Supabase project and environment variables.
- Auth, invitation-only registration, profiles.
- Initial migrations and RLS tests.

### Phase 2 — Workout core
- Exercise library.
- Workout templates and builder.
- Workout logging and history.
- Weekly/monthly progress.

### Phase 3 — Social
- Groups and multiple memberships.
- Group invites.
- Check-in upload and feed.
- Comments/reactions.

### Phase 4 — Competition
- Leaderboards.
- Achievements and XP.
- Challenges and notifications.

### Phase 5 — Hardening and launch
- Security review, accessibility, responsive testing.
- E2E tests and backup/restore plan.
- Deploy staging, then production.

### Phase 6 — Future CV
- Privacy/legal review.
- Opt-in face enrollment.
- Independent FastAPI service.
- Face verification + liveness evaluation.
- Human/manual fallback and monitoring.

## 8. Definition of done for each feature
- Requirements and edge cases documented.
- UI states include loading, empty, error, and success.
- Server-side validation implemented.
- RLS and authorization tested.
- Unit/integration tests added.
- No secrets or private user data in client bundles/logs.
- Responsive behavior checked.
- Changes committed to Git with a clear message.
