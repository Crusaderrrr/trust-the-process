import { api, isNetworkError } from '../api/client';
import { withFinishedNotes, type LastNote } from '../domain/lastNotes';
import type { WorkoutDetail } from '../domain/workoutDoc';
import { settled } from './workoutStore';

// The latest note per exercise, hinted at in the next workout. A copy is kept in localStorage for
// workouts logged offline, and topped up locally when a workout finishes.

const KEY = 'ttp:lastNotes';

export function cachedLastNotes(): LastNote[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as LastNote[];
  } catch {
    return [];
  }
}

function write(entries: LastNote[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries));
  } catch {
    /* storage full: no hints offline */
  }
}

/** From the server; offline, the copy kept on the device. */
export async function getLastNotes(): Promise<LastNote[]> {
  await settled(); // a workout finished a moment ago must have reached the server
  try {
    const entries = await api<LastNote[]>('GET', '/exercises/last-notes');
    write(entries);
    return entries;
  } catch (e) {
    if (isNetworkError(e)) return cachedLastNotes();
    throw e;
  }
}

/** Refreshes the device copy; offline or signed out it stays as it is. */
export const refreshLastNotes = (): Promise<void> => getLastNotes().then(() => {}, () => {});

export const rememberFinishedNotes = (w: WorkoutDetail) => write(withFinishedNotes(cachedLastNotes(), w));

export function forgetLastNotes() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
