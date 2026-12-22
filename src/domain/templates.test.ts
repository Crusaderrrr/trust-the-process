import { describe, expect, it } from 'vitest';
import {
  addSlot,
  layoutSlots,
  nextColor,
  NO_TEMPLATE_COLOR,
  AUTO_COLORS,
  PALETTE,
  removeSlot,
  slotNames,
  startExercises,
  shownColor,
  templateColor,
  templateHex,
  unmatchedExercises,
  updateSlot,
  type TemplateSlot,
} from './templates';

const s = (key: string, ...muscles: TemplateSlot['muscles']): TemplateSlot => ({ key, muscles });
const slots = [s('chest1', 'chest'), s('back', 'back'), s('chest2', 'chest')];
const ex = (id: string) => ({ id });

describe('unmatchedExercises', () => {
  const at = (id: string, muscleGroup: TemplateSlot['muscles'][number]) => ({ id, muscleGroup });

  it('is empty when every exercise fits a section', () => {
    expect(unmatchedExercises(slots, [at('a', 'back'), at('b', 'chest')])).toEqual([]);
  });

  it('returns the exercises no section allows, in workout order', () => {
    const lacking = [at('legs1', 'legs'), at('legs2', 'legs')];
    expect(unmatchedExercises(slots, [at('b', 'back'), ...lacking])).toEqual(lacking);
  });

  it('gives each section to one exercise only', () => {
    // Two chest exercises, one chest section: the second one is left over.
    expect(unmatchedExercises([s('chest', 'chest')], [at('a', 'chest'), at('b', 'chest')])).toEqual([at('b', 'chest')]);
  });

  it('lets a section with several muscles take any of them', () => {
    expect(unmatchedExercises([s('upper', 'chest', 'back')], [at('a', 'back')])).toEqual([]);
  });

  it('returns nothing for an empty workout', () => {
    expect(unmatchedExercises(slots, [])).toEqual([]);
  });
});

describe('startExercises', () => {
  const library = [
    { id: 1, muscleGroup: 'chest' as const },
    { id: 2, muscleGroup: 'chest' as const },
    { id: 3, muscleGroup: 'back' as const },
    { id: 4, muscleGroup: 'legs' as const },
  ];
  const last = [
    { id: 'a', exerciseId: 3 },
    { id: 'b', exerciseId: 4 },
    { id: 'c', exerciseId: 1 },
    { id: 'd', exerciseId: 2 },
  ];
  const preset: TemplateSlot[] = [{ ...slots[0]!, exerciseId: 2 }, slots[1]!, { ...slots[2]!, exerciseId: 99 }];

  it('starts with nothing for empty sections', () => {
    expect(startExercises('sections', preset, library, last)).toEqual([]);
  });

  it('takes the predefined exercises that still exist', () => {
    expect(startExercises('preset', preset, library, last)).toEqual([{ slotKey: 'chest1', exerciseId: 2 }]);
  });

  it('puts the last exercises into matching sections, then the ones that fit none', () => {
    expect(startExercises('last', slots, library, last)).toEqual([
      { slotKey: 'chest1', exerciseId: 1 },
      { slotKey: 'back', exerciseId: 3 },
      { slotKey: 'chest2', exerciseId: 2 },
      { slotKey: null, exerciseId: 4 },
    ]);
  });

  it('keeps each exercise in the section it was in, when known', () => {
    const fills = { chest1: 'd', gone: 'c', back: 'deleted' };
    expect(startExercises('last', slots, library, last, fills)).toEqual([
      { slotKey: 'chest1', exerciseId: 2 },
      { slotKey: 'back', exerciseId: 3 },
      { slotKey: 'chest2', exerciseId: 1 },
      { slotKey: null, exerciseId: 4 },
    ]);
  });

  it('leaves out archived exercises and copes with no last workout', () => {
    expect(startExercises('last', slots, library, [{ id: 'x', exerciseId: 99 }])).toEqual([]);
    expect(startExercises('last', slots, library)).toEqual([]);
  });
});

describe('templates', () => {
  it('numbers only muscles that repeat, following the order', () => {
    expect(slotNames(slots)).toEqual(['Chest 1', 'Back', 'Chest 2']);
    expect(slotNames([slots[0]!, slots[2]!, slots[1]!])).toEqual(['Chest 1', 'Chest 2', 'Back']);
  });

  it('updateSlot changes muscles without renaming any section', () => {
    const next = updateSlot(slots, 'chest1', ['back', 'biceps'], 'Chest 1');
    expect(next[0]).toEqual({ key: 'chest1', muscles: ['back', 'biceps'], name: 'Chest 1' });
    expect(slotNames(next)).toEqual(['Chest 1', 'Back', 'Chest 2']);
  });

  it('updateSlot takes a typed name, ignores a blank one and reports no change', () => {
    expect(slotNames(updateSlot(slots, 'back', ['back'], ' Rows '))).toEqual(['Chest 1', 'Rows', 'Chest 2']);
    expect(updateSlot(slots, 'back', ['back'], '')).toBe(slots);
    expect(updateSlot(slots, 'gone', ['core'], 'X')).toBe(slots);
  });

  it('updateSlot sets and clears the predefined exercise without fixing the name', () => {
    const next = updateSlot(slots, 'back', ['back'], 'Back', 7);
    expect(next[1]).toEqual({ key: 'back', muscles: ['back'], exerciseId: 7 });
    expect(updateSlot(next, 'back', ['back'], 'Back', 7)).toBe(next);
    expect(updateSlot(next, 'back', ['back'], 'Back')).toEqual(slots);
    expect(updateSlot(slots, 'back', ['back'], 'Rows', 7)[1]).toEqual({ key: 'back', muscles: ['back'], name: 'Rows', exerciseId: 7 });
  });

  it('addSlot picks a free key; removeSlot drops by key', () => {
    const added = addSlot(slots, 'chest');
    expect(added.at(-1)).toEqual(s('chest3', 'chest'));
    expect(new Set(added.map((x) => x.key)).size).toBe(added.length);
    expect(removeSlot(slots, 'back').map((x) => x.key)).toEqual(['chest1', 'chest2']);
  });

  it('layoutSlots places filled slots, leaves others empty, and keeps unslotted exercises as extras', () => {
    const { rows, extras } = layoutSlots({ slots }, { chest2: 'b', back: 'gone' }, [ex('a'), ex('b')]);
    expect(rows.map((r) => r.we?.id ?? null)).toEqual([null, null, 'b']);
    expect(rows.map((r) => r.name)).toEqual(['Chest 1', 'Back', 'Chest 2']);
    expect(extras.map((e) => e.id)).toEqual(['a']);
  });

  it('colours: user pick, then default per template, then the no-template colour', () => {
    expect(templateColor('upper')).toBe(shownColor(PALETTE[0]));
    expect(templateHex('upper')).toBe(PALETTE[0]);
    expect(templateColor('lower', { lower: '#ffffff' })).toBe('#ffffff');
    expect(templateColor(null)).toBe(NO_TEMPLATE_COLOR);
    expect(templateColor('custom-1')).toBe(NO_TEMPLATE_COLOR);
  });

  it('nextColor takes the first unused colour, then cycles', () => {
    expect(nextColor([PALETTE[0], PALETTE[2]])).toBe(PALETTE[1]);
    expect(nextColor([...AUTO_COLORS, AUTO_COLORS[0]])).toBe(AUTO_COLORS[1]);
  });
});

it('only the automatic colours are redrawn by themes', () => {
  expect(shownColor(AUTO_COLORS[1])).toBe(`var(--template-2, ${AUTO_COLORS[1]})`);
  expect(shownColor('#e5e5e5')).toBe('#e5e5e5');
  expect(shownColor(NO_TEMPLATE_COLOR)).toBe(NO_TEMPLATE_COLOR);
});
