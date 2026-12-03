import type { MuscleGroup } from './exercises';
import { t } from '../i18n';

// A template is an ordered list of sections. Each section is one exercise slot restricted to a
// muscle group, filled during the workout. Built-in for now; user-made templates come later.

export type TemplateSlot = { key: string; name: string; muscle: MuscleGroup };
export type Template = { id: string; name: string; slots: TemplateSlot[] };

// Names are in the UI language, which is fixed for the page's lifetime (i18n).
const slots = (...defs: [MuscleGroup, number?][]): TemplateSlot[] =>
  defs.map(([muscle, n]) => {
    const name = t(`muscle.${muscle}`);
    return { key: n ? `${muscle}${n}` : muscle, name: n ? `${name} ${n}` : name, muscle };
  });

export const TEMPLATES: Template[] = [
  {
    id: 'upper',
    name: t('template.upper'),
    slots: slots(
      ['chest', 1],
      ['back', 1],
      ['chest', 2],
      ['back', 2],
      ['triceps'],
      ['biceps'],
    ),
  },
  {
    id: 'lower',
    name: t('template.lower'),
    slots: slots(
      ['legs', 1],
      ['shoulders', 1],
      ['legs', 2],
      ['shoulders', 2],
      ['legs', 3],
      ['shoulders', 3],
    ),
  },
];

/** Slot key → id of the workout exercise that fills it. */
export type SlotFills = Record<string, string>;

/**
 * Template slots in order, each with its exercise (null = still empty), then the exercises that
 * belong to no slot. A slot whose exercise was removed is empty again.
 */
export function layoutSlots<E extends { id: string }>(
  template: Template,
  fills: SlotFills,
  exercises: E[],
): { rows: { slot: TemplateSlot; we: E | null }[]; extras: E[] } {
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const rows = template.slots.map((slot) => ({ slot, we: byId.get(fills[slot.key] ?? '') ?? null }));
  const used = new Set(rows.flatMap((r) => (r.we ? [r.we.id] : [])));
  return { rows, extras: exercises.filter((e) => !used.has(e.id)) };
}

/** Colours a template can take; the first two are the defaults of Upper / Lower. */
export const PALETTE = ['#38bdf8', '#f59e0b', '#a78bfa', '#f472b6', '#f87171', '#2dd4bf', '#a3e635', '#e5e5e5'] as const;
/** Workouts that used no template. */
export const NO_TEMPLATE_COLOR = '#bdf53f';

const DEFAULT_COLORS: Record<string, string> = { upper: PALETTE[0], lower: PALETTE[1] };

/** The user's pick for a template, else its default. */
export const templateColor = (id: string | null | undefined, picked: Record<string, string> = {}): string =>
  (id && (picked[id] ?? DEFAULT_COLORS[id])) || NO_TEMPLATE_COLOR;
