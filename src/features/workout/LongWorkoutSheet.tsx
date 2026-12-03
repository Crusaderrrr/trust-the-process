import { useState } from 'react';
import { Button } from 'glisse';
import Icon from '../../components/Icon';
import Sheet from '../../components/Sheet';
import { formatDuration, longWorkoutMarks } from '../../domain/workout';
import { useDbQuery, useNow } from '../../hooks/useDbQuery';
import { ackLongWorkout, cachedMaxWorkout, getMaxWorkout, longWorkoutAck } from '../../repositories/longWorkout';
import { t } from '../../i18n';

/**
 * Asks once a live workout runs past the expected maximum from Settings, 4 h by default (and
 * again at 8, 12…): finish, fix the duration, or keep going. Closing the sheet without an answer hides it until the workout is opened again.
 */
export default function LongWorkoutSheet({
  workoutId,
  startedAt,
  hidden,
  onFinish,
  onChangeDuration,
}: {
  workoutId: string;
  startedAt: string;
  hidden: boolean;
  onFinish: () => void;
  onChangeDuration: () => void;
}) {
  const now = useNow(10_000);
  const [dismissed, setDismissed] = useState(0);
  const [acked, setAcked] = useState(() => longWorkoutAck(workoutId));
  // The device copy first, so the question also comes offline.
  const limit = useDbQuery(getMaxWorkout, [], { key: 'max-workout', initial: cachedMaxWorkout }) ?? cachedMaxWorkout();
  const marks = longWorkoutMarks(startedAt, now, limit);

  if (hidden || marks === 0 || marks <= Math.max(acked, dismissed)) return null;
  return (
    <Sheet title={t('long.title')} onClose={() => setDismissed(marks)}>
      <p className="mb-4 flex items-start gap-2 text-neutral-400">
        <Icon name="warning" className="h-5 w-5 shrink-0 text-amber-400" />
        {t('long.body', { time: formatDuration((now - Date.parse(startedAt)) / 1000) })}
      </p>
      <div className="flex flex-col gap-2 pb-2">
        <Button size="lg" variant="filled" icon={<Icon name="finish" />} onClick={onFinish}>
          {t('long.finish')}
        </Button>
        <Button size="lg" icon={<Icon name="clock" className="h-5 w-5" />} onClick={onChangeDuration}>
          {t('duration.change')}
        </Button>
        <Button
          size="lg"
          onClick={() => {
            ackLongWorkout(workoutId, marks);
            setAcked(marks);
          }}
        >
          {t('long.keep')}
        </Button>
      </div>
    </Sheet>
  );
}
