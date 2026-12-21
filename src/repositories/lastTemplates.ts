import { api } from '../api/client';
import { withFinishedTemplate, type LastTemplate } from '../domain/lastTemplates';
import type { WorkoutDetail } from '../domain/workoutDoc';
import { settled } from './workoutStore';

// The exercises of the last workout per template, for starting the next one with them. Read from
// the copy in localStorage (so it works offline), which is topped up locally when a workout finishes.

const KEY = 'ttp:lastTemplates';

function cached(): LastTemplate[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as LastTemplate[];
  } catch {
    return [];
  }
}

function write(entries: LastTemplate[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(entries));
  } catch {
    /* storage full: such a workout starts with empty sections */
  }
}

export const lastWithTemplate = (templateId: string): LastTemplate | undefined => cached().find((e) => e.templateId === templateId);

export async function refreshLastTemplates(): Promise<void> {
  await settled(); // a workout finished a moment ago must have reached the server
  write(await api<LastTemplate[]>('GET', '/workouts/last-templates'));
}

export const rememberFinishedTemplate = (w: WorkoutDetail) => write(withFinishedTemplate(cached(), w));

export function forgetLastTemplates() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
