import { describe, expect, it } from 'vitest';
import { datesBetween, monthGrid, templateStrip, usedTemplates } from './calendar';
import { NO_TEMPLATE_COLOR, PALETTE, shownColor } from './templates';

const used = (...templateIds: (string | null)[]) => templateIds.map((templateId) => ({ templateId }));

describe('template strip', () => {
  it('has one segment per workout that used a template, in order, skipping blank workouts', () => {
    expect(templateStrip(used('upper', null, 'lower'))).toEqual([shownColor(PALETTE[0]), shownColor(PALETTE[2])]);
    expect(templateStrip(used(null))).toEqual([]);
    expect(templateStrip([])).toEqual([]);
  });

  it('has at most three segments', () => {
    expect(templateStrip(used('upper', 'lower', 'upper', 'lower'))).toHaveLength(3);
  });

  it('uses the colour the user picked for a template', () => {
    expect(templateStrip(used('upper'), { upper: PALETTE[7] })).toEqual([shownColor(PALETTE[7])]);
  });

  it('falls back to the no-template colour for a template it does not know', () => {
    expect(templateStrip(used('deleted-template'))).toEqual([NO_TEMPLATE_COLOR]);
  });
});

describe('used templates', () => {
  const day = (...ws: [string | null, string][]) => ({ workouts: ws.map(([templateId, title]) => ({ templateId, title })) });

  it('lists each template once, in the order first used, named after its first workout', () => {
    const days = [day(['upper', 'Upper A']), day(), day([null, 'Evening workout'], ['lower', 'Legs']), day(['upper', 'Upper B'])];
    expect(usedTemplates(days)).toEqual([
      { id: 'upper', title: 'Upper A' },
      { id: 'lower', title: 'Legs' },
    ]);
  });

  it('is empty when no workout used a template', () => {
    expect(usedTemplates([day([null, 'Evening workout'])])).toEqual([]);
  });
});

describe('calendar', () => {
  it('builds Monday-first month grids', () => {
    const oct = monthGrid(2026, 9); // Oct 1 2026 is a Thursday
    expect(oct.slice(0, 4)).toEqual([null, null, null, '2026-10-01']);
    expect(oct.filter(Boolean)).toHaveLength(31);
    expect(monthGrid(2026, 1).filter(Boolean)).toHaveLength(28);
    expect(datesBetween('2026-12-30', '2027-01-02')).toEqual([
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
    ]);
  });
});
