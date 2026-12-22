import { describe, expect, it } from 'vitest';
import type { Session } from './progress';
import { monthlyReport, reportMonths, type ReportWorkout } from './report';

const workout = (id: string, date: string, volume: number): ReportWorkout => ({
  id,
  title: id,
  date,
  startedAt: `${date}T10:00:00.000Z`,
  finishedAt: `${date}T11:00:00.000Z`,
  volume,
  exercises: [{ sets: 3, groups: ['chest'] }],
});
const session = (workoutId: string, date: string, weightKg: number): Session => ({
  workoutId,
  date,
  sets: [{ weightKg, reps: 5, setType: 'normal' }],
});

const history = [workout('c', '2026-12-02', 999), workout('b', '2026-11-20', 300), workout('a', '2026-11-02', 500), workout('o', '2026-10-30', 100)];
const sessions = new Map([
  [1, [session('o', '2026-10-30', 60), session('a', '2026-11-02', 70), session('b', '2026-11-20', 75), session('c', '2026-12-02', 80)]],
]);

describe('monthly report', () => {
  it('lists finished months with workouts, newest first', () => {
    expect(reportMonths(history.map((w) => w.date), '2026-12-22')).toEqual(['2026-11', '2026-10']);
    expect(reportMonths(['2025-12-31'], '2026-01-01')).toEqual(['2025-12']);
    expect(reportMonths([], '2026-01-01')).toEqual([]);
  });

  it('sums the month and compares it with the one before', () => {
    const r = monthlyReport('2026-11', history, sessions);
    expect(r.current).toMatchObject({ workouts: 2, volume: 800, sets: 6 });
    expect(r.previous).toMatchObject({ workouts: 1, volume: 100 });
    expect(r.prs).toBe(6); // weight, 1RM and volume, twice
    expect(r.previousPrs).toBe(0);
    expect(r.best?.id).toBe('a');
    expect(r.records.map((x) => [x.workoutId, x.value])).toEqual([['b', 75]]);
    expect(r.top).toEqual([{ exerciseId: 1, workouts: 2, last: '2026-11-20' }]);
    expect(r.weeks.map((w) => w.volume)).toEqual([500, 0, 300]);
  });

  it('has nothing to compare the first month with', () => {
    expect(monthlyReport('2026-10', history, sessions).previous).toBeNull();
  });
});
