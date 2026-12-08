import { BUILTIN_PROGRAMS, findTemplate } from '../domain/programs';
import type { SlotFills, TemplateSlot } from '../domain/templates';

// Which template an active workout was started from and which exercise fills each slot.
// Kept on this device only (like the offline copy of the workout); finishing drops the empty
// slots, so nothing about the template ends up in the saved workout. The sections are copied at
// start, so editing the template does not reshuffle a workout in progress.

export type TemplateRun = { templateId: string; slots: TemplateSlot[]; fills: SlotFills };

const key = (workoutId: string) => `ttp.template.${workoutId}`;

export function getRun(workoutId: string): TemplateRun | null {
  try {
    const raw = localStorage.getItem(key(workoutId));
    if (!raw) return null;
    const run = JSON.parse(raw) as Omit<TemplateRun, 'slots'> & { slots?: TemplateSlot[] };
    // Runs started before sections were copied only know a built-in id.
    const slots = run.slots?.every((s) => s.muscles) ? run.slots : findTemplate(BUILTIN_PROGRAMS, run.templateId)?.slots;
    return slots ? { ...run, slots } : null;
  } catch {
    return null;
  }
}

const write = (workoutId: string, run: TemplateRun) => localStorage.setItem(key(workoutId), JSON.stringify(run));

export const startRun = (workoutId: string, template: { id: string; slots: TemplateSlot[] }) =>
  write(workoutId, { templateId: template.id, slots: template.slots, fills: {} });

export function fillSlot(workoutId: string, slotKey: string, weId: string) {
  const run = getRun(workoutId);
  if (run) write(workoutId, { ...run, fills: { ...run.fills, [slotKey]: weId } });
}
