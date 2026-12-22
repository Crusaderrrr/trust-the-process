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
- [ ] Weekly sets per muscle group against a target range
- [ ] Workout list: search, and a filter by template
- [ ] A monthly goal (workouts or tonnage) shown in the report

## First-run guide
- [ ] One-time guide when the user first opens the app, showing that the main features of other apps
  are here: start an empty workout or from a template, the usual exercises, our grips, import from
  Hevy. Idea: a few full-screen cards with Next and Skip.

## Logging
- [ ] RPE per set
- [ ] Supersets
- [ ] Per-exercise notes that persist across workouts (seat height, grip)
- [ ] Plate calculator / warm-up set generator

## Exercises
- [ ] Exercise types: duration (Plank), weighted / assisted bodyweight, distance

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
- [ ] Link templates to weekdays (Mon = Push, …)

## Records and stats
- [ ] On finishing, show if the whole workout's tonnage is a record
- [x] Show past records (Progress → Recent records, and in each monthly report)
- [x] Training streak (weeks in a row)

## Body
- [ ] Body weight / measurements tracking

## Themes
- [x] Amber (dark) and Terracotta (light) themes (0.28.0)
- [x] Midnight, Snow, Mono and Plum themes (0.29.0)
- [ ] App icon and install splash stay black and white (the Mono logo) in every theme

## Deload reminder
- [ ] Setting: remind me to do a deload week every N weeks or months (the user picks the interval)
