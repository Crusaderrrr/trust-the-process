# TODO

Feature work that isn't done yet. The plan to go public is in `ROADMAP.md`; what's built is in
`PROGRESS.md`.

## Progress tab (was History)
- [x] Monthly report in the app, with a notification on the 1st
- [ ] Save a report as PDF (the print dialog has to be checked on an iPhone first)
- [ ] Email the monthly report (accounts have no email address yet)
- [x] Muscle distribution
- [x] Most used exercises
- [x] Pick a concrete date range
- [ ] Workout list: search, and a filter by template
- [ ] A monthly goal (workouts or tonnage) shown in the report

## First-run guide
- [x] One-time guide when the user first opens the app, showing that the main features of other apps
  are here: start an empty workout or from a template, the usual exercises, our grips, import from
  Hevy. Idea: a few full-screen cards with Next and Skip.

## Logging
- [ ] Per-exercise notes that persist across workouts (seat height, grip)

## Programs and templates
A program is a named set of workout templates. Today there are only the built-in Upper body and
Lower body templates.
- [x] Built-in programs for the most popular splits, with a template for each workout: push / pull /
  legs, 3-day split, bro split, upper / lower (4 days, reusing the Upper and Lower templates), etc.
- [x] "From template": the user picks a program and is offered that program's templates
- [x] User-made programs: create one and name it, then create templates inside it ("Create template"
  does nothing yet)
- [x] Template creation: add concrete exercises, not only muscle-group sections
- [ ] Template creation: a rest timer per exercise or per section

## Records and stats
- [ ] On finishing, show if the whole workout's tonnage is a record
- [x] Show past records (Progress → Recent records, and in each monthly report)
- [x] Training streak (weeks in a row)

## Themes
- [x] Amber (dark) and Terracotta (light) themes (0.28.0)
- [x] Midnight, Snow, Mono and Plum themes (0.29.0)
- [ ] App icon and install splash stay black and white (the Mono logo) in every theme

## Before the subscription
Build these before charging (the tiers themselves: ROADMAP.md Phase 10).

Reasons to pay (premium):
- [ ] Progression suggestions ("try 62.5 kg today") from previous sets
- [ ] Weekly sets per muscle group against a target range (today: totals per period on Profile)
- [ ] Body weight, measurements and progress photos
- [ ] Plate calculator and warm-up set generator
- [ ] Multi-week programs with planned progression (today's programs are sets of templates)
- [ ] Deload reminder: every N weeks or months, the user picks the interval

Expected by people switching (free):
- [ ] Supersets (the Hevy import drops them today)
- [ ] RPE per set (same)
- [ ] Exercise types: duration (Plank), weighted / assisted bodyweight, distance
- [ ] Link templates to weekdays (Mon = Push, …)

Needed to sell at all:
- [ ] Public sign-up with email, password reset and account deletion (ROADMAP.md Phase 3)
- [ ] Payments (Play Billing, e.g. through RevenueCat); the server decides who is premium
- [ ] Premium limits. Proposed, not decided: free = Mono and Lime themes, 4 own templates, 3 months of
      charts; premium = all themes, monthly reports, unlimited templates, all-time charts, muscle
      distribution, records, AI summary and AI connection. A lapsed account keeps its data and
      templates, and goes back to Mono. JSON export and import stay free.
- [ ] Check that the RepDB licence allows a paid app
- [ ] Decide the country to be paid in (ROADMAP.md D1)

## AI integration
- [x] Text summary of the last 4 / 12 weeks to paste into the user's own assistant (Settings → Data)
- [ ] MCP server (`/mcp`), read-only: recent workouts, exercise history, records, weekly volume. Needs a
      way to log in (OAuth, or a personal access token) and a place in the security review
- [ ] Let the assistant propose templates; the user approves them in the app before anything is saved

## Later
- [ ] Health Connect
- [ ] Home screen widget
- [ ] Shareable workout cards
- [ ] Wear OS app
