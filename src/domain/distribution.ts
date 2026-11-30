import { addDays } from './dates';
import type { MuscleGroup } from './exercises';

/** The hexagon's corners, clockwise from the top left. */
export const AXES = ['back', 'chest', 'core', 'shoulders', 'arms', 'legs'] as const;
export type Axis = (typeof AXES)[number];

/** Days in each period; null = everything, which has nothing before it to compare with. */
export const PERIODS = { '1m': 30, '3m': 90, '1y': 365, all: null } as const;
export type Period = keyof typeof PERIODS;

// Full body and cardio target no corner.
const AXIS_OF: Partial<Record<MuscleGroup, Axis>> = {
  back: 'back',
  chest: 'chest',
  core: 'core',
  shoulders: 'shoulders',
  biceps: 'arms',
  triceps: 'arms',
  legs: 'legs',
  glutes: 'legs',
};

export type DistributionWorkout = {
  date: string;
  startedAt: string;
  finishedAt: string | null;
  volume: number;
  /** `groups`: the muscle groups the exercise targets. */
  exercises: { sets: number; groups: MuscleGroup[] }[];
};

export type Totals = { workouts: number; seconds: number; volume: number; sets: number; axes: Record<Axis, number> };

function totals(workouts: DistributionWorkout[]): Totals {
  const sum: Totals = {
    workouts: workouts.length,
    seconds: 0,
    volume: 0,
    sets: 0,
    axes: { back: 0, chest: 0, core: 0, shoulders: 0, arms: 0, legs: 0 },
  };
  for (const w of workouts) {
    if (w.finishedAt) sum.seconds += (Date.parse(w.finishedAt) - Date.parse(w.startedAt)) / 1000;
    sum.volume += w.volume;
    for (const e of w.exercises) {
      sum.sets += e.sets;
      // once per corner: biceps + triceps on one exercise is still one set for the arms
      for (const axis of new Set(e.groups.flatMap((g) => AXIS_OF[g] ?? []))) sum.axes[axis] += e.sets;
    }
  }
  return sum;
}

/** Totals of the period ending `today`, and of the equally long one before it. */
export function distribution(workouts: DistributionWorkout[], period: Period, today: string) {
  const days = PERIODS[period];
  if (days === null) return { current: totals(workouts), previous: null };
  const from = addDays(today, 1 - days);
  const previousFrom = addDays(from, -days);
  return {
    current: totals(workouts.filter((w) => w.date >= from)),
    previous: totals(workouts.filter((w) => w.date >= previousFrom && w.date < from)),
  };
}
