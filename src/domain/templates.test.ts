import { describe, expect, it } from 'vitest';
import { addSlot, layoutSlots, nextColor, NO_TEMPLATE_COLOR, PALETTE, removeSlot, slotNames, templateColor, updateSlot, type TemplateSlot } from './templates';

const s = (key: string, muscle: TemplateSlot['muscle']): TemplateSlot => ({ key, muscle });
const slots = [s('chest1', 'chest'), s('back', 'back'), s('chest2', 'chest')];
const ex = (id: string) => ({ id });

describe('templates', () => {
  it('numbers only muscles that repeat, following the order', () => {
    expect(slotNames(slots)).toEqual(['Chest 1', 'Back', 'Chest 2']);
    expect(slotNames([slots[0]!, slots[2]!, slots[1]!])).toEqual(['Chest 1', 'Chest 2', 'Back']);
  });

  it('updateSlot sets muscle and label; labelled sections do not count towards numbering', () => {
    const named = updateSlot(slots, 'chest1', 'chest', ' Incline ');
    expect(slotNames(named)).toEqual(['Incline', 'Back', 'Chest']);
    expect(updateSlot(named, 'chest1', 'core', '')[0]).toEqual(s('chest1', 'core'));
    expect(updateSlot(slots, 'back', 'back', '')[1]).toBe(slots[1]);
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
