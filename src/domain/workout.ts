import type { SetType } from './sets';
import { parseLocalDate, toLocalDate } from './dates';
import { t } from '../i18n';

export function defaultTitle(d: Date): string {
  const h = d.getHours();
  if (h >= 5 && h < 12) return t('title.morning');
  if (h >= 12 && h < 17) return t('title.afternoon');
  if (h >= 17 && h < 22) return t('title.evening');
  return t('title.night');
}

/** Live clock: "4:05", "1:02:03". */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** Rest timer choices (seconds); 0 = off. */
export const REST_OPTIONS = [0, 30, 45, 60, 75, 90, 120, 150, 180, 240, 300];

export function formatRest(seconds: number): string {
  return seconds === 0 ? t('rest.off') : formatClock(seconds);
}

/** Compact duration for cards: "45m", "1h 5m". */
export function formatDuration(totalSeconds: number): string {
  const m = Math.max(0, Math.round(totalSeconds / 60));
  return m >= 60 ? t('unit.hm', { h: Math.floor(m / 60), m: m % 60 }) : t('unit.m', { m });
}

type SummarySet = { weightKg: number | null; reps: number | null; setType: SetType; completed: number };

/** Completed-set count and volume (warm-ups excluded from volume, as in progress stats). */
export function summarize(sets: SummarySet[]): { sets: number; volume: number } {
  let count = 0;
  let volume = 0;
  for (const s of sets) {
    if (!s.completed) continue;
    count++;
    if (s.setType !== 'warmup') volume += (s.weightKg ?? 0) * (s.reps ?? 0);
  }
  return { sets: count, volume };
}

/**
 * Finish time of a workout ended at `now` (ms): never earlier than its start plus the logged
 * cardio time (a 30 min treadmill session makes the workout at least 30 min). Cardio stores its
 * duration in `reps`, in seconds; timed exercises can't overlap, so their total is the minimum.
 */
export function finishedAtFor(
  w: { startedAt: string; exercises: { isCardio: number; sets: { completed: number; reps: number | null }[] }[] },
  now: number,
): string {
  const cardioSeconds = w.exercises
    .filter((e) => e.isCardio)
    .flatMap((e) => e.sets)
    .reduce((sum, s) => sum + (s.completed ? (s.reps ?? 0) : 0), 0);
  return new Date(Math.max(now, Date.parse(w.startedAt) + cardioSeconds * 1000)).toISOString();
}

/**
 * How long a workout is expected to last at most (Settings), in minutes: a live workout past it
 * is probably forgotten, so the app asks whether it is still going.
 */
export const DEFAULT_MAX_WORKOUT_MINUTES = 240;
export const MAX_WORKOUT_OPTIONS = [60, 90, 120, 150, 180, 240, 300, 360];

/** Settings label for a length in minutes: "4h", "2h 30m", "45m". */
export function formatLimit(minutes: number): string {
  return minutes >= 60 && minutes % 60 === 0 ? t('unit.h', { h: minutes / 60 }) : formatDuration(minutes * 60);
}
/** A workout with sets done but shorter than this was probably logged late. */
export const SHORT_WORKOUT_SECONDS = 5 * 60;

/**
 * How many times over its expected maximum a live workout has run: with 4 h, 0 under 4 h, 1 from
 * 4 h, 2 from 8 h… "Keep working out" answers one mark, so the question comes back at the next.
 */
export function longWorkoutMarks(startedAt: string, now: number, maxMinutes: number): number {
  return Math.max(0, Math.floor((now - Date.parse(startedAt)) / 60000 / maxMinutes));
}

export function isSuspiciouslyShort(durationSeconds: number, completedSets: number): boolean {
  return completedSets > 0 && durationSeconds < SHORT_WORKOUT_SECONDS;
}

export type ManualTimes = { date: string; startedAt: string; finishedAt: string };

/**
 * Start and end of a workout set by hand: local date, "HH:MM" start and whole minutes.
 * 'invalid' for a bad date, time or duration; 'future' if it would end after `now` (ms).
 */
export function manualTimes(
  date: string,
  time: string,
  minutes: string,
  now: number,
): ManualTimes | 'invalid' | 'future' {
  const m = Number(minutes);
  const [h, min] = time.split(':').map(Number);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isInteger(m) || m <= 0 || h === undefined || min === undefined) {
    return 'invalid';
  }
  if (!Number.isInteger(h) || !Number.isInteger(min)) return 'invalid';
  const start = parseLocalDate(date);
  start.setHours(h, min, 0, 0);
  const end = start.getTime() + m * 60000;
  if (end > now) return 'future';
  return { date: toLocalDate(start), startedAt: start.toISOString(), finishedAt: new Date(end).toISOString() };
}
