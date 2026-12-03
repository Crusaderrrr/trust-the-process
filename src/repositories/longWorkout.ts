import { api } from '../api/client';
import { DEFAULT_MAX_WORKOUT_MINUTES } from '../domain/workout';

// The expected maximum workout length lives in the account's settings; a copy is kept on the
// device so the live workout can still ask when it is offline.
const LIMIT_KEY = 'ttp.maxWorkoutMinutes';

export function cachedMaxWorkout(): number {
  const n = Number(localStorage.getItem(LIMIT_KEY));
  return Number.isInteger(n) && n > 0 ? n : DEFAULT_MAX_WORKOUT_MINUTES;
}

export async function getMaxWorkout(): Promise<number> {
  const { maxWorkoutMinutes } = await api<{ maxWorkoutMinutes: number }>('GET', '/settings');
  localStorage.setItem(LIMIT_KEY, String(maxWorkoutMinutes));
  return maxWorkoutMinutes;
}

export async function setMaxWorkout(minutes: number) {
  await api('PUT', '/settings/max-workout', { minutes });
  localStorage.setItem(LIMIT_KEY, String(minutes));
}

// Which mark (see domain/workout longWorkoutMarks) of the active workout the user answered
// "Keep working out" to. Kept on this device only, like the template run: one
// entry, since only one workout is active at a time.

const KEY = 'ttp.longWorkoutAck';

export function longWorkoutAck(workoutId: string): number {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { workoutId: string; marks: number } | null;
    return raw?.workoutId === workoutId ? raw.marks : 0;
  } catch {
    return 0;
  }
}

export const ackLongWorkout = (workoutId: string, marks: number) =>
  localStorage.setItem(KEY, JSON.stringify({ workoutId, marks }));
