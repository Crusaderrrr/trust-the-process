import { expect, test } from 'vitest';
import { distribution, type DistributionWorkout } from './distribution';

const workout = (date: string, exercises: DistributionWorkout['exercises']): DistributionWorkout => ({
  date,
  startedAt: `${date}T10:00:00.000Z`,
  finishedAt: `${date}T11:00:00.000Z`,
  volume: 100,
  exercises,
});

const history = [
  workout('2026-11-30', [{ sets: 3, groups: ['biceps', 'triceps'] }, { sets: 2, groups: ['chest', 'shoulders'] }]),
  workout('2026-11-01', [{ sets: 4, groups: ['glutes'] }, { sets: 1, groups: ['cardio'] }]), // 30th day back
  workout('2026-10-31', [{ sets: 5, groups: ['back'] }]), // previous period
  workout('2026-01-01', [{ sets: 7, groups: ['core'] }]),
];

test('splits into the current and previous period and counts sets per corner', () => {
  const { current, previous } = distribution(history, { from: '2026-11-01', to: '2026-11-30' });
  expect(current).toEqual({
    workouts: 2,
    seconds: 7200,
    volume: 200,
    sets: 10,
    axes: { back: 0, chest: 2, core: 0, shoulders: 2, arms: 3, legs: 4 },
  });
  expect(previous).toMatchObject({ workouts: 1, sets: 5, axes: { back: 5 } });
});

test('all time has no previous period', () => {
  const { current, previous } = distribution(history, { from: '', to: '2026-11-30' });
  expect(current).toMatchObject({ workouts: 4, sets: 22 });
  expect(previous).toBeNull();
});
