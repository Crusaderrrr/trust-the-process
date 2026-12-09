import { describe, expect, it } from 'vitest';
import {
  addSlot,
  layoutSlots,
  nextColor,
  NO_TEMPLATE_COLOR,
  PALETTE,
  removeSlot,
  slotNames,
  templateColor,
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
    expect(templateColor('upper')).toBe(PALETTE[0]);
    expect(templateColor('lower', { lower: '#ffffff' })).toBe('#ffffff');
    expect(templateColor(null)).toBe(NO_TEMPLATE_COLOR);
    expect(templateColor('custom-1')).toBe(NO_TEMPLATE_COLOR);
  });

  it('nextColor takes the first unused colour, then cycles', () => {
    expect(nextColor([PALETTE[0], PALETTE[2]])).toBe(PALETTE[1]);
    expect(nextColor([...PALETTE, PALETTE[0]])).toBe(PALETTE[1]);
  });
});
