# CLAUDE.md — Trust The Process (TTP)

Workout tracker (Hevy-inspired). React + TypeScript PWA talking to a Hono + Postgres server
(`server/`), invite-only accounts, shipped as a Docker image (`Dockerfile`), hosted on Render with a
Neon Postgres database. Started as an
offline-only SQLite/OPFS app on GitHub Pages; that was replaced in v2 (merged to `main`
2026-10-27). Current status lives in `PROGRESS.md` — update it when
a task changes state. The plan to go public is `ROADMAP.md`; unscheduled feature work lives in `TODO.md`.

## Working agreement
- No plan approval needed for small work: implement directly, track in `PROGRESS.md`.
- Don't add dependencies without asking first.
- Small, focused commits with clear messages. One concern per commit.
- If a request is ambiguous or seems wrong, say so and propose a fix — don't silently improvise.

## Versioning
- The app version is `version` in `package.json` (shown in Settings → About), 0.5.0 from 2026-11-25.
- Bump it with every change that ships: `npm version <patch|minor> --no-git-tag-version`, in the same push.
  Patch = fixes and small changes (renames, restyling); minor = a new feature or section. Unless the
  owner names the level, decide yourself and say which you picked.

## Commands
- `npm run db:dev` — local Postgres (Docker, port 5433); server tests need it
- `npm run dev:server` — API (needs `DATABASE_URL`); `npm run dev` — Vite, proxies `/api`
- `npm test` — Vitest · `npm run build` · `npm run lint` · `npm run typecheck`
- `docker compose up -d --build` — the whole stack on one machine (see `.env.example`); not production

Run `typecheck` and `test` before saying a task is done.

## Production
- Render web service `ttp` (Docker, free plan, Frankfurt) + Neon Postgres. A push to `main` deploys
  by itself; migrations run when the server starts.
- Secrets (`DATABASE_URL`, …) live in Render's environment settings, never in the repo.
- The free instance sleeps after 15 minutes without requests, and its timers sleep with it (rest and
  monthly report pushes). Render's health check is a static file, so it doesn't keep Neon awake.

## Dev account
Test account `dev` on the running app (production DB, not admin): log in there to try new features.
- Credentials: `DEV_ACCOUNT_USERNAME` / `DEV_ACCOUNT_PASSWORD` in [`.env`](.env) (gitignored). This repo is
  public and the app is on the internet, so never put the password in a tracked file.
- `npm run seed:dev` resets its workouts to fresh test data through the API, and can't touch other
  accounts (`server/dev-seed.ts`).

## Guide
- A new user-facing feature gets an entry in `src/domain/guide.ts` and its text in both languages, in the
  same change. Simple features get a line; our own ones get the steps.

## Architecture rules
- UI → `src/repositories/` → `src/api/client.ts` → Hono routes in `server/routes/` → Postgres.
  SQL only in `server/` (migrations in `server/migrations/`, never edit an applied one).
- Every row is owned by a user; every query filters by the session's user. Exception: `catalog_exercise` /
  `catalog_image`, shared reference data (RepDB, `server/catalog.ts`). Its licence forbids republishing:
  never commit the dataset or its images.
- `src/domain/` is pure TypeScript: no React, no DB/API imports. Every function there has tests.
- Active workout is local-first: edits apply to a cached document, mirrored to `localStorage`,
  saved whole with debounce + retry (`repositories/workoutStore.ts`). Persist every action.
- TypeScript strict; no `any`.

## Gotchas
- Local dates via `domain/dates.ts` only — never `toISOString()` for calendar dates.
- ISO weekdays (1 = Mon … 7 = Sun); convert from JS `getDay()` in one helper.
- `HashRouter`. Writes must be JSON (CSRF guard); CSP is strict.

## Style
- UI language: English + Russian. All UI text goes through `t()` / `tn()` (`src/i18n`); every key in both `en.ts` and `ru.ts`. Mobile-first, dark mode default, Tailwind. kg only.
- Functional components + hooks. Feature folders under `src/features/`.
- Prefer clarity over cleverness; explain non-obvious decisions in a short comment.

## Themes
- Seven themes: `original`, `amber`, `terracotta` (light), `midnight`, `snow` (light), `mono`, `plum`. Each is a
  set of CSS variables in `src/themes/<id>.css`; the looks that use them are in `themes/glass.css` (`.ui-*`
  classes) and `index.css`, never in components. New theme: see `themes/index.ts`.
- Template colours are stored as hex; a theme may redraw the five automatic ones (`--template-1…5`) to keep
  them clear of its accent. A template's colour is picked in its editor (Profile → Workout programs).
- No literal colours in components: `green-*` is the accent, `neutral-*` runs page (950) to text (100) and is
  inverted in a light theme, `ink` is for dividers / presses / outlines, `on-accent` for text on the accent.
  Colours with a fixed meaning (delete red, ratings, template colours, PR gold) stay the same in every theme.
- "Glassy style" means: give the component the matching `.ui-*` class, styled as in `themes/glass.css`.
