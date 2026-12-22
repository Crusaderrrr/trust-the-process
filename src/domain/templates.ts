import type { MuscleGroup } from './exercises';
import { t } from '../i18n';

// A template is an ordered list of sections. Each section is one exercise slot restricted to some
// muscle groups, filled during the workout. Built-in and user programs live in ./programs.

/**
 * `name`: the user's label; without one the section is named after its first muscle.
 * `exerciseId`: the predefined exercise, used when workouts start with those (`TemplateStart`).
 */
export type TemplateSlot = { key: string; muscles: MuscleGroup[]; name?: string; exerciseId?: number };
export type Template = { id: string; name: string; slots: TemplateSlot[] };

/**
 * Display name per section, in order: the user's label, else the muscle, numbered when the template
 * has it more than once. Derived until edited, so reordering renumbers and an untouched template
 * follows the UI language.
 */
export function slotNames(slots: TemplateSlot[]): string[] {
  const total = new Map<MuscleGroup, number>();
  for (const { muscles, name } of slots) if (!name) total.set(muscles[0]!, (total.get(muscles[0]!) ?? 0) + 1);
  const seen = new Map<MuscleGroup, number>();
  return slots.map(({ muscles, name: own }) => {
    if (own) return own;
    const muscle = muscles[0]!;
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
  return [...slots, { key: `${muscle}${n}`, muscles: [muscle] }];
}

/**
 * Changes a section's muscles, name and predefined exercise. No section's shown name changes by itself: the edited one
 * keeps its name unless another was typed, and a neighbour that would be renumbered keeps its own.
 * Returns the same array if nothing changed.
 */
export function updateSlot(
  slots: TemplateSlot[],
  key: string,
  muscles: MuscleGroup[],
  name: string,
  exerciseId?: number,
): TemplateSlot[] {
  const shown = slotNames(slots);
  const i = slots.findIndex((s) => s.key === key);
  const old = slots[i];
  if (!old) return slots;
  const typed = name.trim() || shown[i]!;
  const sameMuscles = muscles.length === old.muscles.length && muscles.every((m) => old.muscles.includes(m));
  const preset = exerciseId === undefined ? {} : { exerciseId };
  if (sameMuscles && typed === shown[i]) {
    if (exerciseId === old.exerciseId) return slots;
    // Only the exercise changed: a name that follows the muscle and the UI language keeps doing so.
    return slots.map((s, j) => (j === i ? { key, muscles: s.muscles, ...(s.name && { name: s.name }), ...preset } : s));
  }

  const next = slots.map((s, j) => (j === i ? { key, muscles, name: typed, ...preset } : s));
  const after = slotNames(next);
  return next.map((s, j) => (after[j] === shown[j] || j === i ? s : { ...s, name: shown[j]! }));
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

/**
 * Distributes exercises over the sections. One in `known` goes to its section there; then each of the
 * others, in the workout's order, takes the first still-free section whose muscles include its muscle.
 * The rest are `extras`, in order.
 */
export function assignSlots<E extends { muscleGroup: MuscleGroup }>(
  slots: TemplateSlot[],
  exercises: E[],
  known: Map<string, E> = new Map(),
): { bySlot: Map<string, E>; extras: E[] } {
  const bySlot = new Map([...known].filter(([key]) => slots.some((s) => s.key === key)));
  const placed = new Set(bySlot.values());
  const extras = exercises.filter((e) => {
    if (placed.has(e)) return false;
    const slot = slots.find((s) => !bySlot.has(s.key) && s.muscles.includes(e.muscleGroup));
    if (slot) bySlot.set(slot.key, e);
    return !slot;
  });
  return { bySlot, extras };
}

/** Exercises that fit no section of the template. */
export const unmatchedExercises = <E extends { muscleGroup: MuscleGroup }>(slots: TemplateSlot[], exercises: E[]): E[] =>
  assignSlots(slots, exercises).extras;

/** What a workout started from a template begins with: empty sections, the last workout's exercises, or the predefined ones. */
export const TEMPLATE_STARTS = ['sections', 'last', 'preset'] as const;
export type TemplateStart = (typeof TEMPLATE_STARTS)[number];

/**
 * Exercises to start a template workout with, in section order; `slotKey` null = fits no section.
 * `last` / `lastFills`: the exercises of the last workout with the template, and which section each
 * was in if known. Exercises missing from `library` (archived, deleted) are left out.
 */
export function startExercises(
  mode: TemplateStart,
  slots: TemplateSlot[],
  library: { id: number; muscleGroup: MuscleGroup }[],
  last: { id: string; exerciseId: number }[] = [],
  lastFills: SlotFills = {},
): { slotKey: string | null; exerciseId: number }[] {
  if (mode === 'sections') return [];
  const byId = new Map(library.map((e) => [e.id, e]));
  if (mode === 'preset') {
    return slots.flatMap((s) => (s.exerciseId && byId.has(s.exerciseId) ? [{ slotKey: s.key, exerciseId: s.exerciseId }] : []));
  }
  const usable = last.flatMap((e) => {
    const x = byId.get(e.exerciseId);
    return x ? [{ ...e, muscleGroup: x.muscleGroup }] : [];
  });
  const known = new Map(
    Object.entries(lastFills).flatMap(([key, id]) => {
      const e = usable.find((x) => x.id === id);
      return e ? [[key, e] as const] : [];
    }),
  );
  const { bySlot, extras } = assignSlots(slots, usable, known);
  return [
    ...slots.flatMap((s) => {
      const e = bySlot.get(s.key);
      return e ? [{ slotKey: s.key, exerciseId: e.exerciseId }] : [];
    }),
    ...extras.map((e) => ({ slotKey: null, exerciseId: e.exerciseId })),
  ];
}

/** Colours a template can take. */
export const PALETTE = ['#38bdf8', '#f59e0b', '#a78bfa', '#f472b6', '#f87171', '#2dd4bf', '#a3e635', '#e5e5e5'] as const;
/** Workouts that used no template: the theme's accent. Not a hex, so it can't be stored as a pick. */
export const NO_TEMPLATE_COLOR = 'var(--color-green-500)';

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
