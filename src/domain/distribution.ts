import type { Period } from './dates';
import type { MuscleGroup } from './exercises';
import { previousPeriod } from './progress';

/** The hexagon's corners, clockwise from the top left. */
export const AXES = ['back', 'chest', 'core', 'shoulders', 'arms', 'legs'] as const;
export type Axis = (typeof AXES)[number];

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

export function totals(workouts: DistributionWorkout[]): Totals {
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

export const inPeriod = <T extends { date: string }>(items: T[], { from, to }: Period) =>
  items.filter((x) => x.date >= from && x.date <= to);

/** Totals of the period, and of the equally long one before it (none when it has no start). */
export function distribution(workouts: DistributionWorkout[], period: Period) {
  const before = previousPeriod(period);
  return {
    current: totals(inPeriod(workouts, period)),
    previous: before && totals(inPeriod(workouts, before)),
  };
}
