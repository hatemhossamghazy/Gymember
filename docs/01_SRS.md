# GYMVERSE — Software Requirements Specification
**Version:** 0.1 (Planning Draft)  
**Date:** 19 November 2026  
**Status:** Initial product baseline

## 1. Product overview
GYMVERSE is a private, social fitness platform for a group of friends. Members create workout plans, record sets/reps/weights, track progress over time, check in at their own gyms, join multiple groups, and compete through group and global leaderboards.

The first release is invitation-only. The registration mechanism must be configurable so public registration can be enabled later without redesigning user accounts.

## 2. Goals
- Make workout planning and workout logging simple.
- Preserve a historical record of every completed workout; never overwrite previous weeks.
- Encourage consistency through streaks, achievements, challenges, and leaderboards.
- Let users share gym check-ins with all groups they belong to.
- Keep personal data private and enforce access rules server-side.
- Add face verification and liveness checks later as an optional, separately deployable capability.

## 3. Out of scope for MVP
- Training a face-recognition model from scratch.
- Medical advice, injury diagnosis, or automated prescription of training programs.
- Nutrition/macros tracking.
- Payments/subscriptions.
- Public discovery of users or groups.
- Automatic proof that a background is a gym. Face verification proves identity only; GPS and other signals are supporting evidence, not definitive proof of gym attendance.

## 4. Roles and permissions
### Guest
- Can view the sign-in and invitation registration screens.
- Cannot access member content.

### Member
- Own profile and workout plans.
- Log and view own workout sessions.
- Create/join/leave multiple groups.
- View content and rankings in groups they belong to.
- Create check-ins and control their visibility.
- Manage own account and privacy settings.

### Group admin
- All member permissions within their group.
- Manage group name/description and membership invitations.
- Remove members and moderate group posts/comments.
- Create group challenges.

### Platform admin
- Create, revoke, expire, and inspect invitation codes.
- Manage users and platform settings.
- Review reports and moderate abuse.
- No routine access to private biometric data or private workout details.

## 5. Functional requirements

### 5.1 Authentication and invitations
- FR-AUTH-01: Users can register with email, password, username, display name, and a valid invitation code.
- FR-AUTH-02: Invitation codes can have expiry dates, usage limits, and active/revoked status.
- FR-AUTH-03: Codes are stored as secure hashes where practical; raw codes are shown only at creation.
- FR-AUTH-04: Users can sign in, sign out, and reset passwords.
- FR-AUTH-05: Registration mode is configurable: `invite_only` initially, with a future `public` mode.
- FR-AUTH-06: Usernames are unique and validated.
- FR-AUTH-07: Authentication and authorization are enforced on the server and database, not only in the UI.

### 5.2 Profiles
- FR-PROF-01: Each member has a profile with username, display name, avatar, bio (optional), and created date.
- FR-PROF-02: Members can edit their own profile.
- FR-PROF-03: Members can set profile visibility and check-in sharing preferences.
- FR-PROF-04: Gym name and approximate gym location are optional profile settings; precise location history is not public by default.

### 5.3 Exercise library
- FR-EX-01: The platform provides a searchable exercise library.
- FR-EX-02: Exercise records include name, target muscle, secondary muscles, equipment, instructions, and optional media URL.
- FR-EX-03: Members can create custom exercises.
- FR-EX-04: Custom exercises are private to their creator by default, with an option to share them with a group or platform library later.
- FR-EX-05: Exercise names and units are validated; users can choose kg or lb.

### 5.4 Workout plan builder
- FR-PLAN-01: Members can create, rename, edit, duplicate, activate, archive, and delete their own plans.
- FR-PLAN-02: Plans can start from templates such as PPL, Upper/Lower, Bro Split, Arnold Split, and Full Body.
- FR-PLAN-03: A plan contains ordered workout days and optional rest days.
- FR-PLAN-04: Each workout day contains ordered exercises.
- FR-PLAN-05: Each planned exercise can define target sets, rep range, rest duration, and notes.
- FR-PLAN-06: Members can add custom days and custom exercises.
- FR-PLAN-07: Editing a plan must not alter historical workout sessions already completed.
- FR-PLAN-08: A member can have one active plan at a time in MVP; archived plans remain accessible.

### 5.5 Workout logging
- FR-LOG-01: Members can start a workout from an active plan or start a free workout.
- FR-LOG-02: For each exercise, members can record multiple sets with weight, reps, and optional RPE/notes.
- FR-LOG-03: Members can mark an exercise as skipped or substitute another exercise.
- FR-LOG-04: Members can view previous performance for the same exercise while logging.
- FR-LOG-05: A rest timer is available between sets.
- FR-LOG-06: Members can save a workout as draft, complete it, or discard it.
- FR-LOG-07: Completed sessions are immutable in the sense that edits are versioned/audited; they must not silently overwrite history.
- FR-LOG-08: The app calculates workout duration, total sets, and volume where units are consistent.
- FR-LOG-09: Users can view session history by date and plan.

### 5.6 Progress and history
- FR-PROG-01: The system stores every completed workout with its date, exercises, sets, reps, and weights.
- FR-PROG-02: Members can view weekly and monthly summaries.
- FR-PROG-03: Members can view exercise-specific progress charts.
- FR-PROG-04: Members can compare current performance with previous sessions.
- FR-PROG-05: Members can view adherence to the active plan.
- FR-PROG-06: Weekly summaries are derived from session records and are not the sole source of truth.
- FR-PROG-07: The system uses a documented week boundary and timezone per user.

### 5.7 Attendance / gym check-in
- FR-ATT-01: A member can create a check-in by taking or uploading a selfie.
- FR-ATT-02: The check-in stores user, timestamp, image reference, optional gym label, and verification status.
- FR-ATT-03: A member can choose which groups receive the check-in; default is all groups if explicitly enabled by the user.
- FR-ATT-04: A successful check-in updates attendance counts and eligible achievements.
- FR-ATT-05: The system prevents duplicate attendance credit within a configurable period (default: one credited check-in per calendar day).
- FR-ATT-06: Check-in records can be deleted by the owner subject to retention rules; deletion removes or schedules deletion of the image.
- FR-ATT-07: GPS is optional and must be permission-based. Do not expose exact coordinates in group feeds.
- FR-ATT-08: The MVP check-in is a social attendance record, not a guarantee that the user is physically inside a gym.
- FR-ATT-09: The interface clearly distinguishes `selfie_submitted`, `identity_verified`, and `attendance_accepted`.

### 5.8 Social groups
- FR-GRP-01: A member can create and join multiple groups.
- FR-GRP-02: Groups have a name, description, avatar, creator, visibility, and membership list.
- FR-GRP-03: Members join through a group invite code/link or an admin approval flow.
- FR-GRP-04: Each group has an activity feed, members list, leaderboard, and challenges.
- FR-GRP-05: A single check-in can be shared to multiple selected groups without duplicating the underlying attendance record.
- FR-GRP-06: Members can leave groups; group admins can remove members.
- FR-GRP-07: Group admins can moderate posts and comments.
- FR-GRP-08: Feed posts support reactions and comments in a later MVP increment if schedule is constrained.

### 5.9 Leaderboards and achievements
- FR-RANK-01: The system supports monthly attendance, workout consistency, and workout count leaderboards.
- FR-RANK-02: Each member can see their own rank even when outside the visible top positions.
- FR-RANK-03: Rankings are scoped by group and month; an optional all-platform ranking may be added.
- FR-RANK-04: Ranking rules are visible to members and use server-calculated data.
- FR-RANK-05: Workout consistency is calculated as completed planned workout days divided by planned workout days in the period, excluding rest days and approved pauses.
- FR-RANK-06: Attendance leaderboard counts at most one eligible check-in per user per day.
- FR-RANK-07: Achievements include first check-in, attendance streaks, completed workouts, weekly plan completion, and personal records.
- FR-RANK-08: XP and levels are calculated server-side and protected against duplicate event processing.
- FR-RANK-09: The system must avoid ranking users by raw lifted weight across different body sizes or exercise choices.

### 5.10 Notifications
- FR-NOT-01: In-app notifications can inform users about group invitations, reactions, comments, challenges, and achievements.
- FR-NOT-02: Users can configure notification preferences.
- FR-NOT-03: Push/email notifications are not required for the first MVP.

### 5.11 Administration and moderation
- FR-ADM-01: Admins can create/revoke invitation codes.
- FR-ADM-02: Admins can manage users and groups.
- FR-ADM-03: Members can report inappropriate content.
- FR-ADM-04: Admin actions are audit logged.

## 6. Non-functional requirements
- NFR-SEC-01: Use Supabase Auth and PostgreSQL Row Level Security (RLS); deny by default.
- NFR-SEC-02: Validate all inputs on the server and use parameterized database access.
- NFR-SEC-03: Never expose Supabase service-role credentials in browser code.
- NFR-SEC-04: Store images in private buckets and issue short-lived signed URLs where appropriate.
- NFR-SEC-05: Apply rate limits to registration, invitation validation, check-ins, and social actions.
- NFR-PRIV-01: Collect the minimum personal data needed.
- NFR-PRIV-02: Obtain explicit, informed consent before any face processing.
- NFR-PRIV-03: Provide a non-biometric alternative to check-in.
- NFR-PRIV-04: Provide deletion/export pathways for user data and biometric templates.
- NFR-PRIV-05: Do not use profile photos or face embeddings for unrelated model training.
- NFR-PERF-01: Common dashboard queries should normally complete within 2 seconds under expected small-group usage.
- NFR-UX-01: Responsive design for mobile, tablet, and desktop.
- NFR-REL-01: Database migrations must be version-controlled and repeatable.
- NFR-OBS-01: Log application errors without logging passwords, raw invitation codes, private image URLs, or biometric data.

## 7. MVP acceptance criteria
1. An invited user can register and sign in.
2. A member can create a plan with days and exercises.
3. A member can log sets, reps, and weights and complete a session.
4. Previous sessions remain available after a plan is edited.
5. A member can create/join at least two groups.
6. A member can check in with a selfie and choose groups to share it with.
7. Group members can see permitted feed items.
8. Monthly attendance and consistency rankings show the full ranking and the current user's position.
9. A member can view weekly/monthly progress.
10. RLS prevents a user from reading or modifying another user's private plans and sessions.
11. Invitation-only registration can be switched through configuration.
12. The app works on common mobile screen sizes.

## 8. Product decisions and defaults
- Product name: GYMVERSE (working title; configurable).
- Initial access: invitation-only.
- Group membership: many-to-many; users can join multiple groups.
- Gym locations: users may have different gyms.
- Check-in MVP: selfie + timestamp; GPS optional and private.
- Face verification: future module, not an MVP dependency.
- Face recognition does not prove gym presence; liveness and location are separate signals.
- Default attendance credit: one per local calendar day.
- Default share behavior: user explicitly chooses groups or enables "share with all my groups".
