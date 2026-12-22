# Trust The Process (TTP)

Workout tracker (Hevy-inspired): logging with previous-set hints, rest timer with push, history,
calendar, per-exercise progress. React + TypeScript PWA, Hono + Postgres server,
invite-only accounts.

- `CLAUDE.md` — working rules · `PROGRESS.md` — status ·
  `ROADMAP.md` — plan to go public ·
  `TODO.md` — unscheduled feature work
- `npm run db:dev` then `npm run dev:server` and `npm run dev`; `npm test`, `npm run typecheck`

## Hosting
Render (the Docker image) with a Neon Postgres database. A push to `main` deploys; migrations run on
start. `compose.yaml` runs the same image with its own Postgres, for self-hosting.

## Exercise catalog
Exercise data by [RepDB](https://repdb.co) (repdb.co).

The dataset's free licence allows use inside the app but not republishing it, so it is not in this
repo. Download it from RepDB, then import it into the database once (safe to repeat; it also adds the
exercises to every account):

- local: `npm run import:repdb -- <dataset folder>` (the folder with `exercises.json`)
- production (Neon): the same, with `DATABASE_URL` set to the Neon connection string
- the Docker stack: `docker compose cp <dataset folder> app:/tmp/repdb`, then
  `docker compose exec app node dist-server/cli.js import-repdb /tmp/repdb`

Without the import the app works, with no exercise pictures or instructions.

## Russian library texts
Exercise names, descriptions, instructions and tips are translated once with a [DeepL API Free](https://www.deepl.com/pro-api)
key (500,000 characters a month; the library is about 490,000). After `import-repdb`, with `DEEPL_API_KEY`
and the database's `DATABASE_URL` in your local `.env`:

    npm run translate:repdb

It is safe to run again: only new or changed entries are sent.
