import { useMemo } from 'react';
import { useSidePage } from '../../components/useSidePage';
import { GlassCard, PageBar } from '../../components/ui';
import { mostUsed } from '../../domain/progress';
import { t } from '../../i18n';
import ExerciseUseRow from './ExerciseUseRow';
import { useExerciseMap } from './useExerciseMap';
import { useTraining } from './useTraining';

/** Every exercise ever done, the most used first. */
export default function ExerciseUsageScreen() {
  const data = useTraining();
  const exercises = useExerciseMap();
  const used = useMemo(() => (data ? mostUsed(data.sessions) : []), [data]);
  const { ref, className, slideOut } = useSidePage();

  return (
    <div ref={ref} className={`flex flex-col gap-4 ${className}`}>
      <PageBar title={t('stats.mostUsed')} onBack={slideOut} />
      {data && exercises && (
        <GlassCard>
          <ul className="divide-y divide-white/[0.06] overflow-hidden">
            {used.map((u) => {
              const exercise = exercises.get(u.exerciseId);
              return exercise && <ExerciseUseRow key={u.exerciseId} exercise={exercise} workouts={u.workouts} />;
            })}
            {used.length === 0 && <li className="py-8 text-center text-neutral-500">{t('history.empty')}</li>}
          </ul>
        </GlassCard>
      )}
    </div>
  );
}
