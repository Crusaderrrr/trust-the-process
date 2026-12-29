import { addDays, dayCount } from './dates';
import { e1rm } from './progress';
import { formatTime, formatWeight } from './sets';
import type { WorkoutDetail, WorkoutExercise, WorkoutSet } from './workoutDoc';

// A training log as short Markdown, for the user to paste into their own AI assistant. Written in
// English whatever the app's language: it is read by the assistant, which is told what to reply in.

export const SUMMARY_WEEKS = [4, 12] as const;
export type SummaryWeeks = (typeof SUMMARY_WEEKS)[number];

type SummarySet = Pick<WorkoutSet, 'setType' | 'weightKg' | 'reps' | 'speedKmh' | 'inclinePct' | 'completed'>;
export type SummaryWorkout = Pick<WorkoutDetail, 'date' | 'notes'> & {
  exercises: (Pick<WorkoutExercise, 'name' | 'muscleGroup' | 'isCardio' | 'grip' | 'note'> & { sets: SummarySet[] })[];
};

/** First date of the last `weeks` weeks, today included. */
export const summaryStart = (weeks: SummaryWeeks, today: string) => addDays(today, 1 - weeks * 7);

const round = (n: number) => Math.round(n * 10) / 10;

function setText(s: SummarySet, cardio: boolean): string {
  if (cardio) {
    const speed = s.speedKmh == null ? '' : ` at ${formatWeight(s.speedKmh)} km/h`;
    const incline = s.inclinePct == null ? '' : `, ${formatWeight(s.inclinePct)}% incline`;
    return `${formatTime(s.reps!)}${speed}${incline}`;
  }
  const value = s.weightKg ? `${formatWeight(s.weightKg)}×${s.reps}` : `${s.reps} reps`;
  return s.setType === 'normal' ? value : `${value} (${s.setType})`;
}

/**
 * The summary of the workouts in the period, or null if it holds no finished set. Warm-ups are left
 * out. `replyIn`: a language to ask the assistant to answer in.
 */
export function aiSummary(
  workouts: SummaryWorkout[],
  weeks: SummaryWeeks,
  today: string,
  replyIn?: string,
): string | null {
  const from = summaryStart(weeks, today);
  // One entry per exercise and grip, as the app's progress screen keeps them apart.
  const byExercise = new Map<string, { cardio: boolean; lines: string[]; best: number[] }>();
  const muscleSets = new Map<string, number>();
  const notes: string[] = [];
  const dates: string[] = [];

  for (const w of [...workouts].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))) {
    if (w.date < from || w.date > today) continue;
    let done = false;
    for (const e of w.exercises) {
      const sets = e.sets.filter((s) => s.completed && s.reps !== null && s.setType !== 'warmup');
      if (sets.length === 0) continue;
      done = true;
      const grip = e.grip ? `, ${e.grip.replaceAll('_', ' ')} grip` : '';
      const key = `${e.name}${grip} (${e.muscleGroup})`;
      const entry = byExercise.get(key) ?? { cardio: !!e.isCardio, lines: [], best: [] };
      byExercise.set(key, entry);
      const note = e.note ? ` (note: ${e.note})` : '';
      entry.lines.push(`- ${w.date}: ${sets.map((s) => setText(s, entry.cardio)).join(', ')}${note}`);
      if (entry.cardio) continue;
      muscleSets.set(e.muscleGroup, (muscleSets.get(e.muscleGroup) ?? 0) + sets.length);
      const estimates = sets.map((s) => (s.weightKg ? e1rm(s.weightKg, s.reps!) : null)).filter((x) => x !== null);
      if (estimates.length) entry.best.push(Math.max(...estimates));
    }
    if (!done) continue;
    dates.push(w.date);
    if (w.notes) notes.push(`- ${w.date}: ${w.notes}`);
  }
  if (dates.length === 0) return null;

  // Averaged over the weeks actually trained in: a new user's 2 weeks are not spread over 12.
  const trained = Math.min(weeks, Math.ceil(dayCount(dates[0]!, today) / 7));
  const exercises = [...byExercise].map(([title, { lines, best }]) => {
    const trend = best.length > 1 ? `${round(best[0]!)} → ${round(best.at(-1)!)}` : best.length ? `${round(best[0]!)}` : '';
    return [`### ${title}`, ...(trend ? [`Est. 1RM: ${trend} kg`] : []), ...lines].join('\n');
  });

  return [
    `# Training log: last ${weeks} weeks (${from} to ${today})`,
    'Sets are weight in kg × reps. Warm-up sets are left out. Estimated 1RM: Epley, from sets of up to 12 reps, first and last session.',
    `Workouts: ${dates.length} (${round(dates.length / trained)} per week)`,
    [
      '## Working sets per muscle group, average per week',
      ...[...muscleSets].sort((a, b) => b[1] - a[1]).map(([group, n]) => `- ${group}: ${round(n / trained)}`),
    ].join('\n'),
    '## Exercises',
    ...exercises,
    ...(notes.length ? [['## Workout notes', ...notes].join('\n')] : []),
    '## What I want\nAnalyse my progress and plan how I can keep progressing over the next weeks.' +
      (replyIn ? ` Reply in ${replyIn}.` : ''),
  ].join('\n\n');
}
