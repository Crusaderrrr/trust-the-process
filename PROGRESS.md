# Progress — Trust The Process (TTP)

✅ = built and verified on desktop (mobile viewport); 📱 = confirmed on iPhone.
Live URL: https://crusaderrrr.github.io/

## Decisions
- 2026-10-22 — Hevy-style logging: per-set ✓ completion, Previous column, rest timer, live duration.
- 2026-10-22 — Edit/delete finished workouts in v1.
- 2026-10-22 — History tab in v1.
- 2026-10-22 — Set types now: normal / warmup / drop / failure (`set_type`).
- 2026-10-22 — Hosted as user site `Crusaderrrr.github.io` → base `/`.
- 2026-10-22 — Build all phases continuously; owner tests on iPhone and sends corrections.
- 2026-12-03 — Controls move to Glisse (liquid glass, 0.13.0): tab bar, buttons, chips/segmented controls, sheets, menus, confirm dialogs, search/text inputs, floating bars. Glisse's look replaces `.ui-btn-*` / `.ui-chip*` / `.ui-sheet` / `.ui-tabbar` in both themes. Awaiting owner review on device.
- 2026-12-03 — One theme (0.14.0): the Glass look in the Carbon / Moss Shade / Acid Lime palette with a drifting aqua glow is now `original`; the pre-redesign look is gone. Later themes change only the accent and glow colours. Settings → Appearance turns the glow's drift off.
- 2026-12-03 — Workout duration checks (0.15.0): a live workout past the expected maximum (Settings → Workout → Max workout length, 4 h by default, stored per account with a device copy for offline) asks (on opening it, and again at 2×, 3×…) whether to finish, change the duration or keep going; "keep going" is remembered on the device. Finishing a workout under 5 min that has a set done asks to finish as is or change the duration. Changing the duration sets date, start and minutes (no end in the future) and continues to the save sheet. Also: iOS 26 home-screen app sized with `100lvh` and a layout-contained body, against the WebKit bug that left a bare band under the tab bar. Awaiting owner review on device.
- 2026-12-22 — Themes (0.28.0): Settings → Theme offers Original, Amber (dark) and Terracotta (light). Delete / discard, ratings, template colours and PR gold are the same in all three. Awaiting owner review on device.
- 2026-12-22 — Theme corrections (0.28.1): the theme is picked with pills in each theme's own colours; a template's colour is picked in its editor, no longer on the tonnage chart; automatic template colours are blue, violet, pink, teal and indigo, clear of every accent, and calendar strips have a dark edge. Awaiting owner review on device.
- 2026-12-22 — Terracotta (0.28.2): the mocha status-bar strip is gone; the page colour runs to the top of the screen, as the owner asked.
- 2026-12-22 — Four more themes (0.29.0): Midnight, Snow (light), Mono and Plum. Themes redraw the automatic template colours where one would blend into the accent; the monthly report switch follows the accent (Original keeps iOS green). Awaiting owner review on device.

## Phase 0 — Skeleton + persistence gate ✅ 📱
- [x] Repo, Pages via GitHub Actions, Vite/React/TS/Tailwind, HashRouter, tab bar
- [x] DB worker (`opfs-sahpool`, pool `ttp`) + RPC + migration 1, "open elsewhere" screen
- [x] `domain/dates.ts` + tests, PWA config, deploy workflow
- [x] iPhone: installed, launch counter persists

## Phase 1 — Exercise library ✅
- [x] List + search + muscle-group filter
- [x] Add custom exercise (also from the workout picker)
- [x] Archive (history) / hard-delete (custom, no history); archived list + unarchive

## Phase 2 — Backup ✅
- [x] Export (share sheet on iOS / download elsewhere) as `ttp-YYYY-MM-DD.sqlite3`
- [x] Import with header + `user_version` validation, migrate-forward, reload
- [x] Last-backup date + 14-day nudge (Settings and Today); storage status, build time

## Phase 3 — Workout logging ✅
- [x] `domain/sets.ts` + `domain/workout.ts` + tests
- [x] Start / continue / discard; mini-bar while in progress; minimize
- [x] Multi-select exercise picker; remove / move / replace exercises
- [x] Set table: SET · PREVIOUS · KG · REPS · ✓, set types, swipe/menu delete, add set (pre-fill)
- [x] Rest timer (per-exercise setting, persisted `rest_ends_at`, ±15 s, skip, beep + flash)
- [x] Live duration, volume, set count header
- [x] Finish flow (incomplete-sets prompt, save sheet with summary + PR count)

## Phase 4 — History + edit/delete ✅
- [x] History cards (duration, volume, PRs, exercises) + detail
- [x] Edit finished workout (title, date, start time, minutes, notes, sets)
- [x] Delete workout

## Phase 5 — Plan + calendar + skips ✅
- [x] `plan_version` + Plan screen
- [x] `domain/calendar.ts` + tests
- [x] Month grid (arrows + swipe), day sheet, skip with reason, log past workout
- [x] Missed-days banner on Today (last 14 days); month summary + reasons

## Phase 6 — Progress ✅
- [x] `domain/progress.ts` + tests
- [x] Charts (top weight, e1RM, volume) with 1M / 3M / 1Y / All
- [x] PR cards, session history

## Feedback round 1 (2026-10-22) ✅
- [x] Gap between the workout header and the first exercise
- [x] Log Workout header pinned (header outside the scrolling body)
- [x] Rest timer Skip button green
- [x] Set-type menu: first item no longer clipped; W / D / F letters in yellow / blue / red
- [x] Favourite exercises (★) + Favourites section in Exercises and the picker (migration 2)
- [x] Muscle-group icons on exercises (drawn SVG per muscle group; no image column needed)
- [x] **Data-loss fix**: `preserveOnInitFailure: true` (see SPEC §7)

## Feedback round 2 (2026-10-22) ✅
- [x] Exercise photos (free-exercise-db, public domain) for all 52 seed exercises, bundled offline (replaced in 0.7.0)
- [x] Own photo for any exercise (new-exercise sheet + progress page), stored in DB (migration 3)
- [x] Hevy-style illustrations need a paid license — not used (owner chose free photos)
- [x] DB install retries; stress-tested close→reopen cycles and tab takeover without data loss

## Feedback round 3 (2026-10-22) ✅
- [x] Pages no longer rubber-band off-screen on iOS (document pinned; only content scrolls)
- [x] Grip selector (wide / normal / narrow / parallel wide / parallel normal) on grip exercises,
      remembered per exercise, matched in Previous, shown in History, filterable in Progress
- [x] Bottom sheets portal to <body> so the tab bar can't cover them on iOS
- [x] UI redesign: Material Symbols (filled) icons everywhere, cards, page headers, grouped
      Settings rows, Today week strip + last workout, floating rest bar, area chart with metric tabs

## Feedback round 4 (2026-10-22) ✅
- [x] Settings → Default rest timer, applied to every exercise not customised in a workout
      (migration 5); workout rest menu gains "Use default"

## Feedback round 5 (2026-10-23) ✅
- [x] Treadmill exercise: time / speed / incline sets instead of kg / reps (migration 6)

## Feedback round 6 (2026-10-24) ✅
- [x] Red delete background no longer bleeds through set rows (only mounted while swiped)
- [x] Rest-timer end: screen flash removed (beep later removed too, see 2026-10-27 — system notification is the only signal now)
- [x] Weight/reps auto-propagate to later incomplete sets; dimmed until edited/completed (migration 7)
- [x] Tonnage chart (per week / per workout) on History; ranges 1M / 3M / 1Y / 3Y; per-exercise charts use the same ranges
- [x] Reorder exercises: drag-and-drop sheet (replaces Move up/down)
- [x] Per-session exercise note (migration 7); shown in History detail and the calendar day sheet
- [x] Notifications: real "time's up" system notification (see log); sounds removed

## v2 self-hosted full-stack (merged into `main` 2026-10-27; the original plan doc was removed)
### Phase 7 — Server skeleton ✅
- [x] Hono + postgres.js server (`server/`), migrations runner (`schema_migrations`, advisory lock, one transaction)
- [x] `001_init.sql`: `app_user`, `session`, `invite`, `user_settings`
- [x] Serves the built SPA (hashed assets immutable, rest `no-cache`), `/api/health`, JSON 404 under `/api`
- [x] `Dockerfile`, `compose.yaml` (Postgres internal only, app on 127.0.0.1:3000), `compose.dev.yml` (`npm run db:dev`, port 5433)
- [x] CI (`ci.yml`) on `fullstack` + PRs with a Postgres service; server tests need `npm run db:dev` locally

### Phase 8 — Accounts ✅
- [x] Invite-only sign-up (single-use codes, atomic with user creation), login, logout, `GET /api/auth/me`
- [x] argon2id passwords; sessions = random token in HttpOnly/Secure/SameSite=Lax cookie, only SHA-256 stored, 30-day sliding expiry
- [x] Rate limit 10 / 15 min per client + username (sign-up per client); JSON-only guard for writes (CSRF); 2 MB body limit; CSP + security headers
- [x] Owner CLI: `docker compose exec app node dist-server/cli.js invite [count]` / `users`
- [x] Login / sign-up screen as a gate around the app; Settings → Account (signed in as, log out)
- [x] E2E in Chrome (390×844) against the real server under the CSP: bad invite, sign-up, reload keeps session, logout
- [x] Owner = first account (`is_admin`, migration 002). Settings → **Invite a friend** mints a single-use code as a sign-up link (`/#/signup?invite=…` prefills the form); Share sheet on iOS, copy elsewhere. The very first invite still comes from the CLI.

### Phase 9 — API + client ✅
- [x] Migration 003: `exercise`, `workout` / `workout_exercise` / `workout_set` (client UUIDs), `plan_version` / `plan_day`, `skip`; every row owned by a user; seed library (53 exercises) copied per account at sign-up
- [x] Endpoints: exercises (CRUD, patch, previous), settings, plan, skips, workouts (a workout is one document: `GET/PUT/DELETE /api/workouts/:id`, `/active`, calendar range), history, progress sessions; all filtered by the session's user
- [x] Client: repositories call the API; workout edits are pure functions in `domain/workoutDoc.ts` (tested) applied to a cached document and saved whole, one request at a time (`repositories/workoutStore.ts`)
- [x] `src/db/` (SQLite worker) is no longer loaded; kept only so phase 11 can read a v1 backup. Export/import-database UI, "App launches" and the backup nudge are gone
- [x] E2E in Chrome: sign-up → start → add exercises → sets with auto-fill → reload mid-workout → finish (PR count) → history, tonnage chart, progress page → second workout shows Previous

### Phase 10 — Local-first active workout ✅
- [x] `repositories/workoutStore.ts`: edits apply to the cached document instantly and are mirrored to `localStorage` (`ttp:pending:<id>`); the whole document is PUT after a 1 s debounce, retried with backoff (2 s … 30 s) while the network/server fails, flushed on background / `pagehide` / `online`; copies left in storage are re-saved on the next launch. Last write wins
- [x] "Offline — changes will sync" banner while a save is failing (`App.tsx`, `useSyncFailing`)
- [x] E2E in Chrome (390×844): go offline → fill set + mark done → banner shows, copy in localStorage → back online → synced, banner and copy gone; a stale pending copy is saved on reload
- Not covered: adding/replacing an exercise offline (needs the exercise list + "Previous" from the server); a 4xx refusal drops the local copy

### Phase 11 — Import a v1 backup ✅ (removed again 2026-10-30, see Feedback round 7)
- [x] `POST /api/import` (`server/routes/import.ts`, 20 MB body limit for this route only): one transaction; settings, exercises (matched by name to the account's library, custom ones created), workouts, plan, skips. Ids derive from (account, v1 id), so importing the same file again replaces instead of duplicating. The backup's unfinished workout is left out if the account already has one in progress. Tests in `import.test.ts`
- [x] `src/db/v1reader.worker.ts` reads the `.sqlite3` in memory with sqlite-wasm (no migration, so any v1 schema version 1–7 works) and builds the JSON; Settings → Data → **Import a v1 backup**
- [x] Checked with the real backup (`ttp-2026-10-25.sqlite3`, v7): reader output posted to a real server twice → 1 workout, plan Mon–Fri, skip 22 Oct, default rest 180 s, 3 favourites, no duplicates
- [ ] Click-through of the file picker in a browser (Chrome tool was unavailable)

### Phase 12 — Deploy on the laptop (in progress)
- [x] `DEPLOY.md`: lid/updates/ufw, Docker Engine on Mint, `.env`, compose up, first invite, Tailscale Funnel, v1 data move, nightly `pg_dump` timer (keep 14) + restore, updates, troubleshooting
- [ ] Run it on the laptop (owner); not tested by me
- Skipped on purpose: turning the old GitHub Pages site into a "moved to …" page

## Feedback round 7 (2026-10-30) ✅
- [x] Prefilled sets (from the last workout) are independent: editing one no longer changes the later ones ("Add set" copies still follow)
- [x] Week tonnage axis and tooltip show the range ("26 Oct – 1 Nov")
- [x] Cardio is a category (filter chip, New exercise); creating one makes it time-based. Migration 005 moves Treadmill into it
- [x] Finishing lifts the workout's duration to its logged cardio time (`finishedAtFor`)
- [x] Optional check-in on the Save sheet (Good / Okay / Bad + reasons) and a mood on skipped days (migration 006)
- [x] Calendar: tick for done, amber bar for skipped, mood dot on top. Today's week strip still uses the old fills
- [x] "Import a v1 backup" removed (button, worker, `POST /api/import`, DEPLOY step). `src/db/` is now unused
- Checked in Chrome (390×844): calendar marks, Cardio filter, check-in chips. Not clicked through: the New exercise sheet with Cardio, the skip sheet's mood, a cardio finish

## Rest-timer push (2026-10-30)
- [x] Server sends a Web Push at `rest_ends_at` (`server/push.ts`, `/api/push`, migration 007; `web-push` added with your OK). Saving a workout schedules it, finishing/clearing/deleting cancels, restart restores
- [x] Client registers the device on the first completed set (`notify.ts`); `public/push-sw.js` shows the notification
- [ ] Not verified: real delivery. Chrome in this setup can't grant notification permission, and iPhone push needs HTTPS (Funnel). Scheduler, cancel/reschedule, gone-subscription cleanup and the endpoint allow-list are unit tested with a fake sender

## Feedback round 8 (2026-11-03)
- [x] Calendar: tapping a day with exactly one workout opens it; the options sheet stays for empty days and days with several
- [x] Weekly plan removed: days are only done / skipped / no workout (no planned / missed / extra). Plan screen, `/api/plan`, missed-days banner gone; migration 008 drops `plan_version` / `plan_day`
- [x] Offline exercises: the library is cached in `localStorage` after every load and read from there when the server is unreachable; exercises created offline are queued with a negative temporary id, uploaded when the connection returns, and open workouts are re-pointed to the real id. A workout with a not-yet-uploaded exercise waits (retry with backoff) instead of being sent. Tests: `workoutDoc.test.ts` (id remap)
- [x] "Offline — changes will sync" moved off the top edge (notch / camera cutout): a pill above the tab bar, and inside the workout header below the safe area (`components/SyncBadge.tsx`)
- [x] Offline "Previous" column: `GET /api/exercises/last-sets` (latest completed sets per exercise + grip) is cached in `localStorage` on app start and when the connection returns; a finished workout is folded in locally, so the next offline workout sees it. Lookup mirrors the server rule (`domain/lastSets.ts`, unit tested)
- [ ] Not verified: server tests (Docker wasn't running, so migration 008 and the trimmed `data.test.ts` haven't run) and the offline flow in a browser. The last-sets SQL and its test in `data.test.ts` haven't run either. Editing an exercise (favourite, grip, rest, photo) still needs a connection

## Not verified yet
- iPhone check of Phases 1–6 (owner).
- Missed-day banner end-to-end (needs a plan older than the missed day; logic is unit tested).

## Log
- 2026-10-22 — Spec reviewed; renamed to Trust The Process / `ttp`; schema + gotcha fixes.
- 2026-10-22 — Decisions above folded into SPEC; repo connected.
- 2026-10-22 — Phase 0 implemented and confirmed on iPhone.
- 2026-10-22 — Phases 1–6 implemented. E2E in Chrome (390×844): logging, reload mid-workout,
  finish flow, PRs, history edit, calendar/plan/skip, charts, export → delete → import restore.
- 2026-10-23 — Treadmill (cardio sets) added; E2E in Chrome: log, finish, history, Previous.
- 2026-10-24 — Feedback round 6 implemented; E2E in Chrome (390×844): auto-fill, notes → calendar, reorder, tonnage chart.
- 2026-10-25 — Phases 7–8 on `fullstack`: server skeleton + accounts; tests green, `docker compose up` and sign-up/login/logout verified in Chrome.
- 2026-10-25 — In-app invite links (owner only) added; E2E in Chrome: owner mints link, friend signs up from it, friend has no invite button.
- 2026-10-25 — Phase 9 (API + client) on `fullstack`: workouts as documents, per-account data; E2E in Chrome.
- 2026-10-25 — Phase 10 (local-first active workout) on `fullstack`: local copy, debounced sync with retry, offline banner.
- 2026-10-25 — Phase 11 (v1 backup import) on `fullstack`: API + worker reader + Settings button; real backup imported twice against the dev DB.
- 2026-10-25 — Phase 12: `DEPLOY.md` written; the laptop steps themselves are not run yet.
- 2026-10-26 — "Time's up" system notification on rest-timer end (`features/workout/notify.ts`);
  permission requested on first set completion. Uses the service worker's `showNotification`
  (iOS home-screen PWAs don't support the `Notification()` constructor directly). Verified
  working on two iPhones.
- 2026-10-27 — Grip sets: exercises offer back grips or triceps attachments (rope / V-bar / straight bar); migration 004; tests green. `fullstack` merged into `main`.
- 2026-10-27 — Removed all in-app sounds (the rest-timer beep); the system notification from
  2026-10-26 is now the only "time's up" signal. New sets added for a previously-logged exercise
  are now prefilled (count, weight, reps, set type) from that exercise's last workout instead of
  starting as one empty set.
- 2026-10-30 — Feedback round 7: set-edit and week-label fixes, Cardio category, cardio-aware duration,
  optional check-in + calendar marks, v1 import removed.
- 2026-10-30 — Rest-timer Web Push: notification now comes with the app closed / phone locked (needs deploy + iPhone check).
- 2026-11-05 — Workout templates (built-in Upper/Lower up-down split): Today's start button is split into
  "Start workout" / "From template". A template workout shows empty sections (Chest 1, Back 1, …); tapping
  one opens the picker limited to that muscle group. Sections left empty vanish on finish (nothing new in
  the saved doc; slot fills live in localStorage, `repositories/templateRun.ts`). "Create template" is a stub.
- 2026-11-05 — Template colours + history: workouts store `template_id` (migration 009; workouts logged
  before it stay "no template"); per-account colours in `user_settings.template_colors`. History chart in
  Workout mode: bars take the template colour, filter chips All/Upper/Lower, colour swatches for the
  selected template, template name in the tooltip. Week mode adds everything together.
- 2026-11-05 — Dev account `dev` on the running app (not admin, credentials in `.env`); `npm run seed:dev` resets its
  test data through the API. Checked through the API, not clicked through in a browser. Not seedable: push
  subscriptions and template slot fills (device-only).

## Hevy import (2026-11-17)
- [x] Settings → Data → "Import from Hevy (CSV)": `domain/hevyImport.ts` (parser + tests) → `repositories/dataTransfer.ts` (matches exercises by name, creates unknown ones, PUTs each workout; deterministic ids so re-import replaces)
- [ ] Try on the dev account with the real export (not run against a server yet: Docker was off)
- [x] JSON export/import of finished workouts (`domain/dataExport.ts`, Settings → Data); the same import button reads TTP JSON or Hevy CSV by file extension
- [x] Speed pass: keyed stale-while-revalidate in `useDbQuery`, exercise library opens from the device copy, workout PUT no longer triggers refetches, one query for a workout's Previous sets, removed the unused SQLite layer

## Versioning (2026-11-25)
- [x] Starts at 0.5.0 (rule in `CLAUDE.md`); Settings → About shows version + build date

## Feedback round 10 (2026-11-25)
- [x] Marking days as skipped removed completely (UI, `/api/skips`, seed); migration 011 drops the `skip` table, so saved skips are deleted on deploy
- [x] Cardio set header reads "Incline" (no %)
- [x] Chart ranges: 1W 1M 3M 1Y All (3Y gone), on the History chart and exercise progress
- [x] History tab sections noted in `TODO.md` (then `IDEAS.md`)
- [x] Unfinished-sets sheet: "Finish anyway" (primary), "Complete them", "Keep logging"
- [ ] Keyboard no longer covers the focused field (`keyboardInset.ts`): needs the iPhone check (desktop can't reproduce it)

## Live PR badge (2026-11-20)
- [x] A completed working set that beats the exercise's best top weight or e1RM (earlier sets of the same workout count) gets an amber "PR" tag: `setRecordFlags` in `domain/progress.ts` (tested), history via `sessionsByExercise`, shown in `SetRow`. Live workouts only; no badge for a first-ever exercise, cardio, or while offline
- [ ] Not clicked through in the browser yet. Not done: haptics, whole-workout tonnage record at finish

## Feedback round 9 (2026-11-20)
- [x] Hevy import files variants under our exercises with the matching grip (`HEVY_ALIASES`), re-import replaces and removes old duplicates
- [x] Single-hand triceps grip (migration 010), grip icons, grip selector is a dropdown
- [x] Tonnage chart: drag across bars to select, date + tonnage centred over the chart
- [x] Calendar: Month / Year tabs, year view is twelve small grids (workout and skipped days share a colour)
- [x] Glass-style tab bar; icons on the Export / Import buttons
- [ ] Not clicked through in a browser yet; 010 must run on the deployed DB

## Today first block (2026-11-26)
- [x] Glassy style for the start-workout block, its buttons and the day icon; style noted in CLAUDE.md (0.5.1)
- [x] Glass look on all tabs; Settings → Theme (Glass / Original), themes are CSS files in `src/themes/`

## 0.7.0 — RepDB exercise catalog
- [x] ~700 exercises, start/peak pictures and muscle pictures from RepDB; stored in Postgres, never in git
- [x] Exercise screen: About (muscles, equipment, how-to, form tips, related) | Progress
- [x] Own exercises link to a catalog entry by name ("Butterfly" → Pec Deck) or by hand
- [ ] After deploying: run `import-repdb` once against production (see README)

## 0.8.0
- [ ] "New version available · Update" banner instead of silent background updates (check on the phone)
- [x] Exercises tab keeps the chosen muscle group; glass theme: black background, unfilled controls, solid green
- [x] Grips are chosen only when creating an exercise (any mix); pop-up sheets follow the theme

## 0.9.0 — Russian translation
- [x] Settings → Language (English / Русский), per device; first visit follows the browser language. Switching reloads the app
- [x] All UI text via `t()` / `tn()` (`src/i18n`, plural forms, dates in the chosen locale); `i18n.test.ts` checks both dictionaries match
- [x] Server error codes shown in the UI language; rest-timer push in the device's language (migration 014)
- [x] Not translated (stored data): exercise names, RepDB descriptions / instructions / tips, workout titles already saved
- [ ] Check it in the browser and on the iPhone; 014 must run on the deployed DB. Catalog equipment ids missing from the dictionaries show in English

## 0.10.0 — Russian exercise names and descriptions
- [x] `cli.js translate-repdb` translates the library with DeepL API Free into `catalog_translation` (migration 015); resumable, never in git
- [x] Russian names shown in lists, workouts, history and calendar (search matches both); About tab shows Russian description, steps and tips. Stored names stay English
- [ ] Owner: put `DEEPL_API_KEY` in the server's `.env`, deploy, run `docker compose exec app node dist-server/cli.js translate-repdb`, check the wording

## 0.11.0 — Profile tab
- [x] Navbar has four tabs; Exercises and Settings moved into Profile, behind a Profile | Exercises | Settings switch
- [x] Profile shows the username, workout count, total volume and time, first workout date
- [x] Russian start button says just "Начать" (English unchanged)
- [ ] Check in the browser and on the phone

## 0.11.1 — Glass in the workout screen
- [x] Exercise "…" menu and the rest-timer bar are glass; set rows take the card background, their fields and tick are glass; so are the grip and rest badges and the grip dropdown
- [ ] Check in the browser and on the phone

## 0.12.0 — Slide animations, discard from the mini bar
- [x] The workout screen slides up when opened and down when minimized; sheets (exercise picker included) slide down on close, a bit faster than they open; calendar month and year changes slide sideways. Month and year views share one card with the arrows inside; year days use the month's look
- [x] The "Workout in progress" bar has a delete button (asks first)
- [ ] Check in the browser and on the iPhone

## 0.12.0 — Muscle distribution
- [x] Profile shows a hexagon of sets per muscle group (back, chest, core, shoulders, arms, legs) for 1 month / 3 months / 1 year / all, against the period before, with workouts, duration, volume and sets (EN + RU)
- [x] Muscles come from the library entry's primary muscles, else the exercise's own group; cardio and unlinked full-body exercises fill no corner
- [ ] Check in the browser and on the phone

## 0.12.0 — Profile avatar
- [x] Avatar on the profile, tap to change; stored per account (migration 016)
- [x] Profile totals show workouts and time only
- [x] The Profile | Exercises | Settings switch is gone: Settings is a gear on the profile, Exercises a row; both pages have Back. Exercises and Settings slide in from the right and back out on Back; the gear sits on its own row
- [ ] Check in the browser and on the phone; 016 must run on the deployed DB

## 0.15.6 — New logo
- [x] New TTP logo (lime on carbon) for the favicon and all app icons; `ttp-logo.png` is the new source
- [ ] Check the tab icon and the home-screen icon (re-add to the home screen to refresh it)

## 0.15.7 — Login fields as wide as the button
- [x] Login / sign-up inputs fill the form (glisse capped them at 360px, so they sat left of centre, narrower than the button)
- [ ] Check in the browser

## 0.16.0 — Programs and templates
- [x] Built-in programs: Upper / Lower, Full body, Push / Pull / Legs, 3-day split, Bro split, Arnold split
- [x] "From template": pick the active program (top-left button); create, rename and delete your own
- [x] Template editor: name, drag sections to reorder, add / remove; built-ins can be edited and reset
- [x] An added exercise card animates into the workout
- [ ] Check in the browser and on the phone; 018 must run on the deployed DB

## 0.16.1 — Template editor fixes
- [x] Editor is nearly opaque
- [x] Dragging a section handle moves the section, not the sheet (also in the workout's Reorder)
- [x] Tap a section name to rename it or change its muscle group
- [ ] Check dragging on the phone

## 0.16.3 — Section muscle groups
- [x] A section can take several muscle groups; a hint in "Edit section" says what the buttons do
- [x] Changing them keeps the section name (migration 019)
- [ ] Check in the browser; 019 must run on the deployed DB

## 0.17.0 — Workout programs page
- [x] Profile → Workout programs: slides in like Settings; a program opens in place to show its templates
- [x] Tap a template to edit it; create templates and programs, rename and delete your own
- [ ] Check in the browser and on the phone

## 0.17.1 — "From template" sheet
- [x] Nearly opaque, like the template editor

## 0.18.0 — Add existing templates to own programs
- [x] "Add existing template" in a custom program ("From template" and Profile → Workout programs); adds an independent copy

## 0.19.0 — Apply a template when finishing a blank workout
- [x] Save sheet of a workout started without a template: "Apply template" picks one; exercises the template has no section for are named in a confirm first, and the workout's order is kept
- [x] Title takes the template's name only while it is still the default; a typed title is kept
- [ ] Check in the browser and on the phone

## 0.20.0 — Calendar shows the template used
- [x] Month view: a Mood | Template switch under Month/Year (per device); Template mode draws one dot per workout that used a template, evenly spaced (up to three); the day sheet shows each workout's template colour
- [x] `GET /workouts?from&to` returns `templateId`
- [ ] Check in the browser and on the phone

## 0.20.1 — Calendar: dot switch in the card header
- [x] The Mood / Template buttons moved into the card header, left of the month title, with the arrows at the right; the separate row above the card is gone (month view only)
- [ ] Check in the browser and on the phone (Russian labels are the tight case)

## 0.21.0 — Calendar: mood dot + template strip, with a legend
- [x] No switch any more (replaces 0.20.0/0.20.1): the mood stays the dot at the top of a day, the templates used are a strip at the bottom (one segment per workout, up to three); the check tick is gone (the green cell already means done)
- [x] "This month" lists the templates used with their colours; the day sheet always shows each workout's template colour
- [ ] Check in the browser and on the phone

## 0.22.0 — Rename own exercises
- [x] Exercise page → Exercise settings → Rename exercise, for the user's own (custom) exercises; history and the open workout follow the new name, a name already in use is refused
- [ ] Check in the browser and on the phone

## 0.23.0 — Last note as the placeholder
- [x] The note field of an exercise shows the latest note from an earlier workout as its placeholder (any grip; kept when a workout in between had no note); nothing is saved unless typed
- [x] `GET /exercises/last-notes`, with a device copy for offline
- [ ] Check in the browser and on the phone

## 0.23.1 — Plain background
- [x] The aqua/lime gradient glow behind the app is gone: solid Carbon (`neutral-950`). Its Settings → Appearance → Background animation switch went with it (replaces that part of 0.14.0)
- [ ] Check in the browser and on the phone

## 0.24.0 — What a template workout starts with
- [x] Settings → Workout → From template: empty sections (default), the exercises of the last workout with that template, or predefined exercises; stored per account (`user_settings.template_start`, migration 020) with a device copy for offline
- [x] Template editor: a section can have a predefined exercise (`slots[].exerciseId`)
- [x] Last workout: exercises go back to the section they were in (known on the device that logged it), else to the first section that takes their muscle; ones that fit none are added below. Archived exercises are left out. `GET /workouts/last-templates`, with a device copy
- [ ] Check in the browser and on the phone

## 0.24.1 — One look for all bottom sheets
- [x] Every sheet is nearly opaque, like "From template" (was: only the template ones; the rest were see-through glass)
- [ ] Check in the browser and on the phone

## 0.25.0 — Open a workout from an exercise's chart
- [x] Exercise page → Progress: tap or drag along the chart to select a session (replaces the tooltip); a button below shows its date and value and opens the workout, as in History
- [ ] Check in the browser and on the phone

## 0.25.1 — Settings title beside Back
- [x] The Settings title is smaller and centred, on the same line as the Back button
- [ ] Check in the browser and on the phone

## 0.25.2 — Exercise picker: headings no longer cut off
- [x] In a sheet, the Favourites / All headings are indented to 16px, clear of the list's round corners
- [ ] Check in the browser and on the phone

## 0.26.0 — History tab becomes Progress
- [x] Tab renamed; the workout list is behind "Workouts" at the top (`/history`)
- [x] One date range (presets or concrete dates) for the summary, tonnage chart and muscle distribution, each compared with the period before
- [x] Tonnage by week, workout or month; weeks and months without training show as gaps
- [x] Weekly streak, most used exercises (with a full list), recent records
- [x] Muscle distribution moved here from Profile
- [ ] Check in the browser and on the phone

## 0.27.0 — Monthly reports
- [x] A report for each finished month with a workout: totals against the month before, tonnage by week, best workout, records, most used, muscle distribution; built on the device from the history
- [x] A push on the 1st (9:00–22:00 device time) opens the report; Settings → Notifications → Monthly report turns it off (migration 021)
- [x] A phone gets it only once it has opened this version (that is when its time zone reaches the server)
- [ ] Check in the browser and on the phone: the notification with the app open and closed

## 0.27.1 — Progress: the range selector stays at the top
- [x] 1W / 1M / 3M / 1Y / All sticks to the top once scrolled to, so the dates can be changed from any section
- [ ] Check in the browser and on the phone

## 0.29.1 — Mono by default, black-and-white logo
- [x] A device with no saved theme starts in Mono; one that has run the app before keeps the theme it has
- [x] New white-on-black logo for the favicon, app icons, login screen and splash (`ttp-logo.png`, 512 px)
- [ ] Check in the browser and on the phone (an installed app needs re-adding to show the new icon)

## 0.29.2 — The Original theme is called Lime
- [x] Label only (Лайм in Russian); its id stays `original`, so a saved choice still applies

## 0.29.3 — Exercise info: name and tabs stay in place
- [x] Muscle icon, name, favourite and About / Progress sit at the top; the pictures moved below them, so switching tabs no longer shifts them
- [ ] Check in the browser and on the phone

## 0.29.4 — Login page is always Mono
- [x] The login / sign-up screen is Mono whatever theme the device has saved; the saved one comes back after logging in
- [ ] Check in the browser and on the phone

## 0.29.5 — The active theme button is bigger
- [x] The chosen theme pill rests at 110%, springing to it as part of the tap bounce
- [ ] Check in the browser and on the phone

## 0.29.6 — Grip icons are back
- [x] The workout card's grip list draws each grip's icon again (a Glisse menu instead of the system picker); the progress screen's grip chips have them too
- [ ] Check in the browser and on the phone

## 0.29.7 — Launch splash
- [x] The logo on black shows from the first paint, fading in, and fades out once the first screen is ready; Today's cards rise as it goes
- [ ] Check in the browser and on the phone (cold start of the installed app)

## 0.29.8 — Grip list is less see-through
- [x] The workout card's grip list is nearly solid
- [ ] Check in the browser and on the phone

## 0.30.0 — Summary for your AI
- [x] Settings → Data: the last 4 or 12 weeks as a short text to copy or share into the user's own assistant (sessions per exercise and grip, 1RM trend, weekly sets per muscle, notes)
- [ ] Check in the browser and on the phone

## 0.31.0 — Guide
- [x] New accounts get three welcome cards on Today; four one-time hints (programs, grips, own exercises, progress); Profile → Guide lists every feature; features added later show as "New in the app"
- [x] What was seen is stored on the account (migration 022); existing accounts get no welcome
- [ ] Check in the browser and on the phone (Guide → Show the welcome again)

## 0.31.1 — A guide that is less to read
- [x] Each feature is one row with an icon; tapping it shows a small picture, the text and Open
- [ ] Check in the browser and on the phone
