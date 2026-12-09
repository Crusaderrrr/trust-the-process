import { describe, expect, it } from 'vitest';
import { datesBetween, dayDots, monthGrid } from './calendar';
import { NO_TEMPLATE_COLOR, PALETTE } from './templates';

describe('day dots', () => {
  const day = (mood: 'good' | 'okay' | 'bad' | null, ...templateIds: (string | null)[]) => ({
    mood,
    workouts: templateIds.map((templateId) => ({ templateId })),
  });

  it('shows the mood as one dot, or none without a mood', () => {
    expect(dayDots(day('good', 'upper'), 'mood')).toEqual(['#22C55E']);
    expect(dayDots(day(null, 'upper'), 'mood')).toEqual([]);
  });

  it('shows one template dot per workout, in order, skipping blank workouts', () => {
    expect(dayDots(day(null, 'upper', null, 'lower'), 'template')).toEqual([PALETTE[0], PALETTE[1]]);
    expect(dayDots(day(null, null), 'template')).toEqual([]);
    expect(dayDots(day(null), 'template')).toEqual([]);
  });

  it('caps the template dots at three', () => {
    expect(dayDots(day(null, 'upper', 'lower', 'upper', 'lower'), 'template')).toHaveLength(3);
  });

  it('uses the colour the user picked for a template', () => {
    expect(dayDots(day(null, 'upper'), 'template', { upper: PALETTE[7] })).toEqual([PALETTE[7]]);
  });

  it('falls back to the no-template colour for a template it does not know', () => {
    expect(dayDots(day(null, 'deleted-template'), 'template')).toEqual([NO_TEMPLATE_COLOR]);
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
