import { describe, expect, it } from 'vitest';
import { aiSummary, summaryStart, type SummaryWorkout } from './aiSummary';

type Exercise = SummaryWorkout['exercises'][number];

const set = (weightKg: number, reps: number, more: Partial<Exercise['sets'][number]> = {}) => ({
  setType: 'normal' as const,
  weightKg,
  reps,
  speedKmh: null,
  inclinePct: null,
  completed: 1,
  ...more,
});
const exercise = (more: Partial<Exercise> = {}): Exercise => ({
  name: 'Bench press',
  muscleGroup: 'chest',
  isCardio: 0,
  grip: null,
  note: null,
  sets: [set(70, 8)],
  ...more,
});
const workout = (date: string, exercises: Exercise[] = [exercise()]): SummaryWorkout => ({ date, notes: null, exercises });

const TODAY = '2026-12-29';

describe('summaryStart', () => {
  it('counts whole weeks back, today included', () => {
    expect(summaryStart(4, TODAY)).toBe('2026-12-02');
  });
});

describe('aiSummary', () => {
  it('returns null without a finished set in the period', () => {
    expect(aiSummary([], 4, TODAY)).toBeNull();
    expect(aiSummary([workout('2026-12-01')], 4, TODAY)).toBeNull();
    expect(aiSummary([workout(TODAY, [exercise({ sets: [set(70, 8, { completed: 0 })] })])], 4, TODAY)).toBeNull();
  });

  it('lists an exercise by session, oldest first, with the estimated 1RM trend', () => {
    const text = aiSummary(
      [
        workout('2026-12-26', [exercise({ sets: [set(75, 8), set(75, 6, { setType: 'failure' })] })]),
        workout('2026-12-12', [exercise({ note: 'seat 4', sets: [set(40, 10, { setType: 'warmup' }), set(70, 8)] })]),
      ],
      4,
      TODAY,
    )!;
    expect(text).toContain('### Bench press (chest)\nEst. 1RM: 88.7 → 95 kg\n');
    expect(text).toContain('- 2026-12-12: 70×8 (note: seat 4)\n- 2026-12-26: 75×8, 75×6 (failure)');
    expect(text).not.toContain('40×10');
  });

  it('keeps grips apart', () => {
    const text = aiSummary(
      [workout(TODAY, [exercise({ grip: 'wide' }), exercise({ grip: 'parallel_narrow' as never })])],
      4,
      TODAY,
    )!;
    expect(text).toContain('### Bench press, wide grip (chest)');
    expect(text).toContain('### Bench press, parallel narrow grip (chest)');
  });

  it('averages working sets per muscle group over the weeks trained', () => {
    // first workout 14 days ago: 3 sets over 2 weeks, not over the 12 asked for
    const text = aiSummary(
      [
        workout('2026-12-16', [exercise({ sets: [set(70, 8), set(70, 8)] })]),
        workout(TODAY),
      ],
      12,
      TODAY,
    )!;
    expect(text).toContain('Workouts: 2 (1 per week)');
    expect(text).toContain('- chest: 1.5');
  });

  it('writes bodyweight and cardio sets without weight or 1RM', () => {
    const text = aiSummary(
      [
        workout(TODAY, [
          exercise({ name: 'Pull-up', muscleGroup: 'back', sets: [set(0, 9)] }),
          exercise({ name: 'Treadmill', muscleGroup: 'cardio', isCardio: 1, sets: [set(0, 1500, { speedKmh: 10, inclinePct: 3 })] }),
        ]),
      ],
      4,
      TODAY,
    )!;
    expect(text).toContain('### Pull-up (back)\n- 2026-12-29: 9 reps');
    expect(text).toContain('- 2026-12-29: 25:00 at 10 km/h, 3% incline');
    expect(text).not.toContain('- cardio:');
    expect(text).not.toContain('Est. 1RM:');
  });

  it('includes workout notes and asks for the reply language', () => {
    const text = aiSummary([{ ...workout(TODAY), notes: 'slept badly' }], 4, TODAY, 'Russian')!;
    expect(text).toContain('## Workout notes\n- 2026-12-29: slept badly');
    expect(text.endsWith('Reply in Russian.')).toBe(true);
  });
});
