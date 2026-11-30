import type { SetType } from './sets';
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
