import type { MuscleGroup } from './exercises';
import { t } from '../i18n';

// A template is an ordered list of sections. Each section is one exercise slot restricted to a
// muscle group, filled during the workout. Built-in and user programs live in ./programs.

/** `name`: the user's own label; without one the section is named after its muscle. */
export type TemplateSlot = { key: string; muscle: MuscleGroup; name?: string };
export type Template = { id: string; name: string; slots: TemplateSlot[] };

/**
 * Display name per section, in order: the user's label, else the muscle, numbered when the template
 * has it more than once.
 * Derived, not stored, so reordering renumbers and nothing saved depends on the UI language.
 */
export function slotNames(slots: TemplateSlot[]): string[] {
  const total = new Map<MuscleGroup, number>();
  for (const s of slots) if (!s.name) total.set(s.muscle, (total.get(s.muscle) ?? 0) + 1);
  const seen = new Map<MuscleGroup, number>();
  return slots.map(({ muscle, name: own }) => {
    if (own) return own;
    const n = (seen.get(muscle) ?? 0) + 1;
    seen.set(muscle, n);
    const name = t(`muscle.${muscle}`);
    return total.get(muscle)! > 1 ? `${name} ${n}` : name;
  });
}

/** Appends a section; its key is not used by any other section of the template. */
export function addSlot(slots: TemplateSlot[], muscle: MuscleGroup): TemplateSlot[] {
  const used = new Set(slots.map((s) => s.key));
  let n = 1;
  while (used.has(`${muscle}${n}`)) n++;
  return [...slots, { key: `${muscle}${n}`, muscle }];
}

/** Changes a section's muscle and label (blank = back to the muscle's name). Same object if nothing changed. */
export function updateSlot(slots: TemplateSlot[], key: string, muscle: MuscleGroup, name: string): TemplateSlot[] {
  const own = name.trim();
  return slots.map((s) => {
    if (s.key !== key || (s.muscle === muscle && (s.name ?? '') === own)) return s;
    return own ? { key, muscle, name: own } : { key, muscle };
  });
}

export const removeSlot = (slots: TemplateSlot[], key: string): TemplateSlot[] => slots.filter((s) => s.key !== key);

/** Slot key → id of the workout exercise that fills it. */
export type SlotFills = Record<string, string>;

/**
 * Template slots in order, each with its exercise (null = still empty), then the exercises that
 * belong to no slot. A slot whose exercise was removed is empty again.
 */
export function layoutSlots<E extends { id: string }>(
  template: { slots: TemplateSlot[] },
  fills: SlotFills,
  exercises: E[],
): { rows: { slot: TemplateSlot; name: string; we: E | null }[]; extras: E[] } {
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const names = slotNames(template.slots);
  const rows = template.slots.map((slot, i) => ({ slot, name: names[i]!, we: byId.get(fills[slot.key] ?? '') ?? null }));
  const used = new Set(rows.flatMap((r) => (r.we ? [r.we.id] : [])));
  return { rows, extras: exercises.filter((e) => !used.has(e.id)) };
}

/** Colours a template can take. */
export const PALETTE = ['#38bdf8', '#f59e0b', '#a78bfa', '#f472b6', '#f87171', '#2dd4bf', '#a3e635', '#e5e5e5'] as const;
/** Workouts that used no template. */
export const NO_TEMPLATE_COLOR = '#bdf53f';

/** Defaults of the built-in templates (ids from ./programs). */
const DEFAULT_COLORS: Record<string, string> = {
  upper: PALETTE[0],
  lower: PALETTE[1],
  'fb.full': PALETTE[5],
  'ppl.push': PALETTE[0],
  'ppl.pull': PALETTE[2],
  'ppl.legs': PALETTE[1],
  'split3.chest-triceps': PALETTE[0],
  'split3.back-biceps': PALETTE[2],
  'split3.legs-shoulders': PALETTE[1],
  'bro.chest': PALETTE[0],
  'bro.back': PALETTE[2],
  'bro.shoulders': PALETTE[3],
  'bro.legs': PALETTE[1],
  'bro.arms': PALETTE[4],
  'arnold.chest-back': PALETTE[0],
  'arnold.shoulders-arms': PALETTE[3],
  'arnold.legs': PALETTE[1],
};

/** The user's pick for a template, else its default. */
export const templateColor = (id: string | null | undefined, picked: Record<string, string> = {}): string =>
  (id && (picked[id] ?? DEFAULT_COLORS[id])) || NO_TEMPLATE_COLOR;

/** Colour for a new user template: the first one its program does not use yet, then round again. */
export const nextColor = (used: string[]): string => PALETTE.find((c) => !used.includes(c)) ?? PALETTE[used.length % PALETTE.length]!;
