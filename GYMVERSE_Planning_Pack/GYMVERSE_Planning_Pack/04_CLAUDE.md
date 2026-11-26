# CLAUDE.md — GYMVERSE

## Project mission
Build GYMVERSE, an invitation-only social fitness web application for friends. Users create workout plans, log sets/reps/weights, track historical progress, check in at their own gyms, join multiple groups, and compete through leaderboards and achievements.

Read these documents before making architectural changes:
- `docs/01_SRS.md`
- `docs/02_DATABASE_DESIGN.md`
- `docs/03_SYSTEM_ARCHITECTURE.md`

## Product decisions
- Working product name: GYMVERSE.
- Registration is invitation-only in the first release.
- Registration mode must be configurable to allow public registration later.
- Users can join multiple groups.
- Each user may attend a different gym.
- Workout history must never be overwritten when a plan changes.
- A check-in is one canonical attendance record and can be shared to multiple groups.
- MVP attendance uses a selfie and timestamp. GPS is optional and private.
- Face verification and liveness detection are future modules, not MVP blockers.
- Face verification does not prove gym presence.
- Provide a non-biometric check-in alternative.

## Required engineering practices
1. Use Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui, Supabase, and PostgreSQL unless the owner approves a change.
2. Use strict TypeScript. Avoid `any`; explain unavoidable exceptions.
3. Use Zod validation for untrusted input.
4. Keep server-only secrets out of client components and browser bundles.
5. Enforce authorization on the server and with PostgreSQL RLS. Never rely only on hiding UI controls.
6. Enable RLS on every table exposed through Supabase APIs.
7. Never use the Supabase service-role key in client-side code.
8. Use migrations for database changes. Do not make undocumented manual schema changes.
9. Keep modules small and cohesive. Avoid giant components and duplicated business logic.
10. Preserve historical workout data using snapshots/versioning.
11. Use transactions or secure database functions for invitation consumption, attendance credit, and XP events.
12. Add tests for business rules and access control.
13. Handle loading, empty, error, and success states.
14. Build mobile-first and verify desktop layouts.
15. Do not add dependencies without explaining why they are needed.

## Security and privacy rules
- Never log passwords, raw invitation codes, private image URLs, precise location, face embeddings, or biometric scores.
- Check-in images belong in a private storage bucket.
- Do not publish exact GPS coordinates.
- Ask for explicit opt-in before any future biometric processing.
- Provide deletion and non-biometric alternatives.
- Do not train models on user photos or biometric data.
- Treat user-generated content as untrusted; validate and moderate it.

## UI direction
- Modern, premium fitness product.
- Dark theme as the initial default.
- Use a restrained accent color (orange or lime) and consistent spacing/typography.
- Clear dashboard cards, strong hierarchy, readable charts, and responsive navigation.
- Avoid excessive gradients, visual clutter, and generic AI-generated dashboard patterns.
- Use realistic sample data only in seeded/demo environments; never mix demo data with real accounts.

## Workflow for Claude Code
### Before implementation
- Inspect the repository and current git status.
- Read the three planning documents.
- Summarize the task, affected modules, schema changes, risks, and tests.
- If requirements are ambiguous, ask one focused question instead of guessing.
- For multi-file or architectural tasks, present a plan first and wait for approval.

### During implementation
- Implement one feature slice at a time.
- Prefer complete vertical slices: schema + RLS + server logic + UI + tests.
- Do not silently change product requirements or database architecture.
- Do not overwrite unrelated user changes.
- Keep migrations reversible where practical.
- Run lint, typecheck, and relevant tests after changes.

### After implementation
- Summarize files changed and behavior implemented.
- Report commands/tests run and their results.
- List known limitations and follow-up work.
- Do not claim a test passed unless it was actually run.

## First task
Do not build the entire product immediately.

Start by:
1. Inspecting the repository.
2. Proposing the initial Next.js project setup and folder structure.
3. Proposing the first database migration for profiles, platform settings, invitation codes, and basic RLS.
4. Listing the exact environment variables needed in `.env.example`.
5. Waiting for approval before applying schema or code changes.

## Definition of done
A feature is complete only when its requirements, UI states, server validation, authorization/RLS, tests, and documentation are addressed.
