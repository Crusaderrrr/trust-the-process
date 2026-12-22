import { describe, expect, it } from 'vitest';
import {
  e1rm,
  mostUsed,
  previousPeriod,
  rangePeriod,
  recordEvents,
  records,
  weekStreak,
  personalRecords,
  prCountByWorkout,
  rangeStart,
  sessionStats,
  setRecordFlags,
  tonnage,
  type Session,
} from './progress';

const session = (workoutId: string, date: string, sets: [number, number, string?][]): Session => ({
  workoutId,
  date,
  sets: sets.map(([weightKg, reps, t]) => ({
    weightKg,
    reps,
    setType: (t ?? 'normal') as Session['sets'][number]['setType'],
  })),
});

describe('progress', () => {
  it('estimates 1RM with Epley up to 12 reps', () => {
    expect(e1rm(100, 3)).toBeCloseTo(110);
    expect(e1rm(60, 12)).toBeCloseTo(84);
    expect(e1rm(60, 13)).toBeNull();
  });

  it('flags live PRs by weight or e1RM, only for the set that raises the bar', () => {
    const history = [session('1', '2026-01-01', [[100, 5]])]; // best: 100 kg, e1RM 116.7
    const set = (weightKg: number, reps: number, completed = 1, setType: 'normal' | 'warmup' = 'normal') => ({
      weightKg,
      reps,
      setType,
      completed,
    });
    expect(
      setRecordFlags(history, [
        set(60, 10, 1, 'warmup'), // warm-ups never count
        set(100, 5), // equal, not a PR
        set(100, 6), // more reps at the same weight → e1RM
        set(100, 6), // ties the new best
        set(105, 1), // heavier
        set(110, 5, 0), // not completed
      ]),
    ).toEqual([false, false, true, false, true, false]);
    expect(setRecordFlags([], [set(100, 5)])).toEqual([false]); // first time ever: no PRs
    // Past 12 reps e1RM is null, so a rep record at the same weight is what counts.
    expect(setRecordFlags(history, [set(100, 30), set(100, 30), set(90, 20)])).toEqual([true, false, false]);
  });

  it('computes session stats excluding warm-ups', () => {
    const s = sessionStats(session('1', '2026-01-01', [[40, 10, 'warmup'], [100, 5], [90, 15]]));
    expect(s).toEqual({
      workoutId: '1',
      date: '2026-01-01',
      topWeight: 100,
      e1rm: 100 * (1 + 5 / 30),
      volume: 100 * 5 + 90 * 15,
    });
    expect(sessionStats(session('2', '2026-01-02', [[40, 10, 'warmup']]))).toBeNull();
    expect(sessionStats(session('3', '2026-01-03', [[50, 20]]))?.e1rm).toBeNull();
  });

  it('finds personal records with the date first achieved', () => {
    const stats = [
      sessionStats(session('1', '2026-01-01', [[100, 5]]))!,
      sessionStats(session('2', '2026-01-08', [[100, 5]]))!,
      sessionStats(session('3', '2026-01-15', [[90, 10]]))!,
    ];
    const pr = personalRecords(stats);
    expect(pr.topWeight).toEqual({ value: 100, date: '2026-01-01' });
    expect(pr.e1rm).toEqual({ value: 120, date: '2026-01-15' });
    expect(pr.volume).toEqual({ value: 900, date: '2026-01-15' });
    expect(personalRecords([])).toEqual({ topWeight: null, e1rm: null, volume: null });
  });

  it('counts PRs per workout, ignoring the first session', () => {
    const bench = [
      session('1', '2026-01-01', [[100, 5]]),
      session('2', '2026-01-08', [[105, 5]]), // weight, e1RM, volume → 3
      session('3', '2026-01-15', [[100, 5]]), // nothing
    ];
    const squat = [session('2', '2026-01-08', [[140, 5]]), session('3', '2026-01-15', [[140, 6]])];
    const counts = prCountByWorkout([bench, squat]);
    expect(counts.get('1')).toBeUndefined();
    expect(counts.get('2')).toBe(3);
    expect(counts.get('3')).toBe(2); // squat e1RM + volume
  });
});

describe('tonnage', () => {
  const since = (from: string) => ({ from, to: '2026-12-31' });
  // 2026-10-19 is a Monday, 2026-10-25 the Sunday of that week.
  const ws = [
    { date: '2026-10-25', volume: 300 },
    { date: '2026-10-19', volume: 100 },
    { date: '2026-10-26', volume: 50 },
    { date: '2026-01-01', volume: 999 },
  ];

  it('sums per ISO week keyed by Monday, chronological, ignoring older workouts', () => {
    expect(tonnage(ws, 'week', since('2026-09-01'))).toEqual([
      { date: '2026-10-19', volume: 400, templateId: null },
      { date: '2026-10-26', volume: 50, templateId: null },
    ]);
  });

  it('lists each workout day on its own', () => {
    expect(tonnage(ws, 'workout', since('2026-10-20'))).toEqual([
      { date: '2026-10-25', volume: 300, templateId: null },
      { date: '2026-10-26', volume: 50, templateId: null },
    ]);
  });

  it('filters by template and tags workout bars with it (week bars carry none)', () => {
    const t = [
      { date: '2026-10-19', volume: 100, templateId: 'upper' },
      { date: '2026-10-21', volume: 200, templateId: 'lower' },
      { date: '2026-10-22', volume: 50 },
    ];
    expect(tonnage(t, 'workout', since('2026-10-01'), 'upper')).toEqual([{ date: '2026-10-19', volume: 100, templateId: 'upper' }]);
    expect(tonnage(t, 'workout', since('2026-10-01')).map((b) => b.templateId)).toEqual(['upper', 'lower', null]);
    expect(tonnage(t, 'week', since('2026-10-01'))).toEqual([{ date: '2026-10-19', volume: 350, templateId: null }]);
  });

  it('computes range starts', () => {
    expect(rangeStart('1M', '2026-10-24')).toBe('2026-09-24');
    expect(rangeStart('1W', '2026-10-24')).toBe('2026-10-17');
    expect(rangeStart('All', '2026-10-24')).toBe(''); // sorts before every date
  });
});

describe('periods', () => {
  it('turns a preset into dates and finds the equally long one before', () => {
    expect(rangePeriod('1M', '2026-10-24')).toEqual({ from: '2026-09-24', to: '2026-10-24' });
    expect(previousPeriod({ from: '2026-01-01', to: '2026-01-31' })).toEqual({ from: '2025-12-01', to: '2025-12-31' });
    expect(previousPeriod({ from: '2026-03-10', to: '2026-03-10' })).toEqual({ from: '2026-03-09', to: '2026-03-09' });
    expect(previousPeriod({ from: '', to: '2026-10-24' })).toBeNull();
  });

  it('keeps only workouts inside the period, both ends included', () => {
    const ws = ['2026-01-01', '2026-01-02', '2026-01-03', '2026-01-04'].map((date) => ({ date, volume: 1 }));
    expect(tonnage(ws, 'workout', { from: '2026-01-02', to: '2026-01-03' }).map((b) => b.date)).toEqual([
      '2026-01-02',
      '2026-01-03',
    ]);
  });

  it('fills the weeks and months without training between two bars', () => {
    const ws = [
      { date: '2025-11-12', volume: 10 },
      { date: '2026-01-20', volume: 20 },
    ];
    const all = { from: '', to: '2026-12-31' };
    expect(tonnage(ws, 'month', all).map((b) => [b.date, b.volume])).toEqual([
      ['2025-11-01', 10],
      ['2025-12-01', 0],
      ['2026-01-01', 20],
    ]);
    const weeks = tonnage(ws, 'week', all);
    expect(weeks).toHaveLength(11);
    expect(weeks.filter((b) => b.volume > 0).map((b) => b.date)).toEqual(['2025-11-10', '2026-01-19']);
    expect(tonnage(ws, 'workout', all)).toHaveLength(2); // days off are not bars
  });
});

describe('records and use', () => {
  const bench = [
    session('1', '2026-01-01', [[100, 5]]),
    session('2', '2026-01-08', [[105, 5]]),
    session('3', '2026-01-15', [[105, 6]]),
  ];
  const squat = [session('2', '2026-01-08', [[140, 5]])];
  const byExercise = new Map([
    [7, bench],
    [9, squat],
  ]);

  it('lists record events, none for the first session', () => {
    expect(recordEvents(squat)).toEqual([]);
    expect(recordEvents(bench).map((e) => `${e.workoutId}:${e.metric}`)).toEqual([
      '2:topWeight',
      '2:e1rm',
      '2:volume',
      '3:e1rm',
      '3:volume',
    ]);
  });

  it('keeps one record per exercise and workout, newest first, top weight before 1RM', () => {
    expect(records(byExercise).map((r) => [r.exerciseId, r.workoutId, r.metric])).toEqual([
      [7, '3', 'e1rm'],
      [7, '2', 'topWeight'],
    ]);
  });

  it('ranks exercises by workouts, the more recent first among equals', () => {
    const more = new Map(byExercise).set(3, [session('4', '2026-02-01', [[10, 5]])]);
    expect(mostUsed(more).map((u) => [u.exerciseId, u.workouts])).toEqual([
      [7, 3],
      [3, 1],
      [9, 1],
    ]);
    expect(mostUsed(more, { from: '2026-02-01', to: '2026-02-28' })).toEqual([{ exerciseId: 3, workouts: 1, last: '2026-02-01' }]);
  });

  it('counts two grips in one workout as one workout', () => {
    const twice = [session('1', '2026-01-01', [[10, 5]]), session('1', '2026-01-01', [[12, 5]])];
    expect(mostUsed(new Map([[1, twice]]))[0]!.workouts).toBe(1);
  });
});

describe('weekStreak', () => {
  it('counts weeks in a row across New Year, not broken by the running week', () => {
    // Mondays: 2025-12-22, 2025-12-29, 2026-01-05; then a gap; 2026-01-19
    const dates = ['2025-12-23', '2026-01-01', '2026-01-04', '2026-01-05', '2026-01-19'];
    expect(weekStreak(dates, '2026-01-21')).toEqual({ current: 1, best: 3 });
    expect(weekStreak(dates, '2026-01-27')).toEqual({ current: 1, best: 3 }); // this week: nothing yet
    expect(weekStreak(dates, '2026-02-03')).toEqual({ current: 0, best: 3 });
    expect(weekStreak([], '2026-02-03')).toEqual({ current: 0, best: 0 });
  });
});
