import { addDays, dayCount, isoWeekday, monthOf, addMonths, type Period } from './dates';
import type { SetType, SetValues } from './sets';

export type ProgressSet = SetValues & { weightKg: number; reps: number; setType: SetType };
/** One exercise's completed sets in one finished workout. */
export type Session = { workoutId: string; date: string; sets: ProgressSet[] };
export type SessionStats = {
  workoutId: string;
  date: string;
  topWeight: number;
  e1rm: number | null;
  volume: number;
};
export type Record = { value: number; date: string } | null;
export type PersonalRecords = { topWeight: Record; e1rm: Record; volume: Record };

/** Epley; unreliable beyond 12 reps, so null there. */
export function e1rm(weightKg: number, reps: number): number | null {
  return reps <= 12 ? weightKg * (1 + reps / 30) : null;
}

/** Stats over working sets (warm-ups excluded); null if the session had only warm-ups. */
export function sessionStats(s: Session): SessionStats | null {
  const working = s.sets.filter((x) => x.setType !== 'warmup');
  if (working.length === 0) return null;
  let topWeight = 0;
  let best: number | null = null;
  let volume = 0;
  for (const x of working) {
    topWeight = Math.max(topWeight, x.weightKg);
    volume += x.weightKg * x.reps;
    const est = e1rm(x.weightKg, x.reps);
    if (est !== null && (best === null || est > best)) best = est;
  }
  return { workoutId: s.workoutId, date: s.date, topWeight, e1rm: best, volume };
}

const METRICS = ['topWeight', 'e1rm', 'volume'] as const;

/** Best of each metric with the date it was first reached. */
export function personalRecords(stats: SessionStats[]): PersonalRecords {
  const pr: PersonalRecords = { topWeight: null, e1rm: null, volume: null };
  for (const s of stats) {
    for (const m of METRICS) {
      const v = s[m];
      if (v !== null && v > 0 && (pr[m] === null || v > pr[m].value)) pr[m] = { value: v, date: s.date };
    }
  }
  return pr;
}

export type Metric = (typeof METRICS)[number];
export type RecordEvent = { workoutId: string; date: string; metric: Metric; value: number };

/**
 * Every time a metric beat all earlier sessions of one exercise, oldest first. The first-ever
 * session sets no records. Input: one exercise's sessions in chronological order.
 */
export function recordEvents(sessions: Session[]): RecordEvent[] {
  const events: RecordEvent[] = [];
  const best = { topWeight: 0, e1rm: 0, volume: 0 };
  let first = true;
  for (const session of sessions) {
    const s = sessionStats(session);
    if (!s) continue;
    for (const metric of METRICS) {
      const value = s[metric] ?? 0;
      if (value > best[metric]) {
        if (!first) events.push({ workoutId: s.workoutId, date: s.date, metric, value });
        best[metric] = value;
      }
    }
    first = false;
  }
  return events;
}

/** PRs set per workout. Input: per exercise, sessions in chronological order. */
export function prCountByWorkout(sessionsPerExercise: Session[][]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const sessions of sessionsPerExercise) {
    for (const { workoutId } of recordEvents(sessions)) counts.set(workoutId, (counts.get(workoutId) ?? 0) + 1);
  }
  return counts;
}

export type ExerciseRecord = { exerciseId: number; workoutId: string; date: string; metric: 'topWeight' | 'e1rm'; value: number };

/**
 * Weight and estimated 1RM records as a list, newest first: one entry per exercise and workout,
 * the top weight when it was beaten, else the 1RM. Volume records are only counted, not listed.
 */
export function records(byExercise: Map<number, Session[]>): ExerciseRecord[] {
  const out = new Map<string, ExerciseRecord>();
  for (const [exerciseId, sessions] of byExercise) {
    for (const { workoutId, date, metric, value } of recordEvents(sessions)) {
      if (metric === 'volume') continue;
      const key = `${exerciseId}|${workoutId}`;
      const have = out.get(key);
      // a later event of the same metric in the same workout is higher (another grip)
      if (!have || metric === 'topWeight' || have.metric === 'e1rm') out.set(key, { exerciseId, workoutId, date, metric, value });
    }
  }
  return [...out.values()].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export type ExerciseUse = { exerciseId: number; workouts: number; last: string };

/**
 * Exercises by the number of workouts they were done in within the period (all time without one),
 * most first; among equals the one done most recently.
 */
export function mostUsed(byExercise: Map<number, Session[]>, period?: Period): ExerciseUse[] {
  const out: ExerciseUse[] = [];
  for (const [exerciseId, sessions] of byExercise) {
    const inside = period ? sessions.filter((s) => s.date >= period.from && s.date <= period.to) : sessions;
    if (inside.length === 0) continue;
    out.push({
      exerciseId,
      workouts: new Set(inside.map((s) => s.workoutId)).size,
      last: inside.reduce((d, s) => (s.date > d ? s.date : d), ''),
    });
  }
  return out.sort((a, b) => b.workouts - a.workouts || (a.last < b.last ? 1 : a.last > b.last ? -1 : 0));
}

const monday = (date: string) => addDays(date, 1 - isoWeekday(date));

/**
 * Weeks in a row with at least one workout: the running one and the best ever. A week that is
 * still running and has none yet doesn't end the streak.
 */
export function weekStreak(dates: string[], today: string): { current: number; best: number } {
  const weeks = new Set(dates.map(monday));
  let best = 0;
  let run = 0;
  let previous = '';
  for (const week of [...weeks].sort()) {
    run = previous && addDays(previous, 7) === week ? run + 1 : 1;
    best = Math.max(best, run);
    previous = week;
  }
  let current = 0;
  let week = monday(today);
  if (!weeks.has(week)) week = addDays(week, -7);
  for (; weeks.has(week); week = addDays(week, -7)) current++;
  return { current, best };
}

/**
 * Live PR flags for one exercise's sets in the workout being logged: a completed working set is a
 * PR when its weight or e1RM beats everything earlier, including earlier sets of this workout (so
 * only the set that raises the bar is flagged). No flags for an exercise never logged before.
 */
export function setRecordFlags(
  history: Session[],
  sets: { weightKg: number | null; reps: number | null; setType: SetType; completed: number }[],
): boolean[] {
  const past = history.map(sessionStats).filter((s) => s !== null);
  if (past.length === 0) return sets.map(() => false);
  const pr = personalRecords(past);
  let topWeight = pr.topWeight?.value ?? 0;
  let best = pr.e1rm?.value ?? 0;
  // Earlier working sets as (weight, reps), so a rep record at a weight counts: e1RM is blind past 12 reps.
  const seen = history.flatMap((h) => h.sets.filter((x) => x.setType !== 'warmup'));
  return sets.map((s) => {
    if (!s.completed || s.setType === 'warmup' || !s.weightKg || !s.reps) return false;
    const est = e1rm(s.weightKg, s.reps) ?? 0;
    const w = s.weightKg;
    const bestReps = Math.max(0, ...seen.filter((x) => x.weightKg >= w).map((x) => x.reps));
    const isPr = w > topWeight || est > best || s.reps > bestReps;
    seen.push({ ...s, weightKg: w, reps: s.reps } as (typeof seen)[number]);
    topWeight = Math.max(topWeight, w);
    best = Math.max(best, est);
    return isPr;
  });
}

/** Chart time ranges, in days back from today; null = no limit. */
export const RANGES = { '1W': 7, '1M': 30, '3M': 91, '1Y': 365, All: null } as const;
export type Range = keyof typeof RANGES;

/** First date of the range; '' for no limit, which sorts before every ISO date. */
export const rangeStart = (range: Range, today: string) => {
  const days = RANGES[range];
  return days === null ? '' : addDays(today, -days);
};

/** The chosen preset as dates, ending today. */
export const rangePeriod = (range: Range, today: string): Period => ({ from: rangeStart(range, today), to: today });

/** The equally long period just before; null when the period has no start. */
export function previousPeriod({ from, to }: Period): Period | null {
  if (!from) return null;
  return { from: addDays(from, -dayCount(from, to)), to: addDays(from, -1) };
}

export type TonnageBy = 'workout' | 'week' | 'month';
export type TonnageBar = { date: string; volume: number; templateId: string | null };

/**
 * Total tonnage per workout, per ISO week (keyed by its Monday) or per month (keyed by its 1st),
 * chronological, within the period. Weeks and months without training between two bars are zero
 * bars, so a break shows. `templateId` keeps only workouts started from that template. A "workout"
 * bar carries the template of its first workout of the day (two workouts on one day share a bar);
 * week and month bars have none.
 */
export function tonnage(
  workouts: { date: string; volume: number; templateId?: string | null }[],
  by: TonnageBy,
  { from, to }: Period,
  templateId: string | null = null,
): TonnageBar[] {
  const keyOf = { workout: (d: string) => d, week: monday, month: (d: string) => `${monthOf(d)}-01` }[by];
  const out = new Map<string, { volume: number; templateId: string | null }>();
  for (const w of workouts) {
    if (w.date < from || w.date > to || (templateId && w.templateId !== templateId)) continue;
    const key = keyOf(w.date);
    const bar = out.get(key) ?? { volume: 0, templateId: by === 'workout' ? (w.templateId ?? null) : null };
    bar.volume += w.volume;
    out.set(key, bar);
  }
  const keys = [...out.keys()].sort();
  if (by !== 'workout' && keys.length > 1) {
    const next = (d: string) => (by === 'week' ? addDays(d, 7) : `${addMonths(monthOf(d), 1)}-01`);
    for (let d = next(keys[0]!); d < keys.at(-1)!; d = next(d)) {
      if (!out.has(d)) out.set(d, { volume: 0, templateId: null });
    }
  }
  return [...out].sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, b]) => ({ date, ...b }));
}
