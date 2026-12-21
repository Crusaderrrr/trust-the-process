import { api } from '../api/client';
import { startExercises, TEMPLATE_STARTS, type Template, type TemplateStart } from '../domain/templates';
import { cachedLibrary, listExercises } from './exercises';
import { lastWithTemplate, refreshLastTemplates } from './lastTemplates';
import { fillSlot, getRun, startRun } from './templateRun';
import { addExercises, startWorkout } from './workouts';

// What a workout started from a template begins with. Kept in the account's settings, with a copy on
// the device so a workout can start offline.
const KEY = 'ttp.templateStart';

export function cachedTemplateStart(): TemplateStart {
  try {
    const saved = localStorage.getItem(KEY);
    return TEMPLATE_STARTS.find((m) => m === saved) ?? 'sections';
  } catch {
    return 'sections';
  }
}

function remember(mode: TemplateStart) {
  try {
    localStorage.setItem(KEY, mode);
  } catch {
    /* storage blocked: offline starts with empty sections */
  }
}

export async function getTemplateStart(): Promise<TemplateStart> {
  const { templateStart } = await api<{ templateStart: TemplateStart }>('GET', '/settings');
  remember(templateStart);
  return templateStart;
}

export async function setTemplateStart(mode: TemplateStart) {
  await api('PUT', '/settings/template-start', { mode });
  remember(mode);
}

/** On logout: the next account must not get this one's choice. */
export function forgetTemplateStart() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

/** Brings the device copies up to date while the user is choosing a template; offline they stay as they are. */
export const prepareTemplateStart = (): Promise<unknown> => Promise.allSettled([getTemplateStart(), refreshLastTemplates()]);

/** The library, asked from the server only if the device copy lacks one of `ids`. */
async function libraryWith(ids: number[]) {
  const copy = cachedLibrary(false);
  return ids.every((id) => copy.some((e) => e.id === id)) ? copy : listExercises();
}

async function loadExercises(workoutId: string, template: Template) {
  const mode = cachedTemplateStart();
  if (mode === 'sections') return;
  const last = mode === 'last' ? lastWithTemplate(template.id) : undefined;
  const wanted = mode === 'last' ? (last?.exercises ?? []) : template.slots.flatMap((s) => (s.exerciseId ? [{ exerciseId: s.exerciseId }] : []));
  if (!wanted.length) return;

  const library = await libraryWith(wanted.map((e) => e.exerciseId));
  // Which section each exercise was in, if that workout was logged on this device.
  const lastFills = last && getRun(last.workoutId)?.fills;
  // On a slow connection the user may have filled a section by now: theirs stays.
  const taken = getRun(workoutId)?.fills ?? {};
  const items = startExercises(mode, template.slots, library, last?.exercises, lastFills)
    .filter((x) => !x.slotKey || !taken[x.slotKey])
    .map((x) => ({ ...x, weId: crypto.randomUUID() }));
  if (!items.length) return;

  // Before the add, so the sections are filled when the cards appear.
  for (const { slotKey, weId } of items) if (slotKey) fillSlot(workoutId, slotKey, weId);
  await addExercises(workoutId, items.map((x) => x.exerciseId), items.map((x) => x.weId));
}

const MAX_WAIT_MS = 1500;

/** Starts today's workout from a template, with the exercises the setting asks for. */
export async function startFromTemplate(template: Template): Promise<string> {
  const id = await startWorkout(template);
  startRun(id, template);
  // The workout is usable without them: a failure leaves the sections empty, and on a slow connection
  // it opens anyway and the exercises follow.
  const loading = loadExercises(id, template).catch(console.error);
  await Promise.race([loading, new Promise((resolve) => setTimeout(resolve, MAX_WAIT_MS))]);
  return id;
}
