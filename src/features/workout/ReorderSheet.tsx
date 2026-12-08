import { useState } from 'react';
import Icon from '../../components/Icon';
import Sheet from '../../components/Sheet';
import { useDragOrder } from '../../hooks/useDragOrder';
import { reorderExercises, type WorkoutExercise } from '../../repositories/workouts';
import { t } from '../../i18n';
import { exerciseName } from '../../repositories/exerciseNames';

const ROW = 56; // px, fixed so the pointer position maps straight to a list index

/**
 * Drag the handles to reorder; the new order is saved on drop. Pointer events + touch-action: none
 * on the handle keep the sheet from scrolling under the finger (works the same with mouse).
 */
export default function ReorderSheet({
  workoutId,
  exercises,
  onClose,
}: {
  workoutId: string;
  exercises: WorkoutExercise[];
  onClose: () => void;
}) {
  const [order, setOrder] = useState(exercises.map((e) => e.id));
  const byId = new Map(exercises.map((e) => [e.id, e]));
  const { list, dragging: draggingId, offset, handle } = useDragOrder(order, ROW, setOrder, () => {
    if (order.some((id, i) => id !== exercises[i]!.id)) void reorderExercises(workoutId, order);
  });

  return (
    <Sheet title={t('editor.reorder')} onClose={onClose}>
      <ul ref={list} className="relative pb-2" style={{ height: order.length * ROW + 8 }}>
        {order.map((id, i) => {
          const we = byId.get(id)!;
          const dragging = draggingId === id;
          return (
            <li
              key={id}
              className={`absolute inset-x-0 flex items-center gap-3 rounded-xl px-3 ${
                dragging ? 'z-10 bg-neutral-700 shadow-xl shadow-black/50' : 'bg-neutral-800 transition-transform'
              }`}
              style={{ top: 0, height: ROW - 8, transform: `translateY(${offset(id, i)}px)` }}
            >
              <span className="min-w-0 flex-1 truncate font-medium">{exerciseName(we.name)}</span>
              <button
                className="flex h-10 w-10 touch-none items-center justify-center text-neutral-400"
                aria-label={t('editor.drag', { name: exerciseName(we.name) })}
                {...handle(id, i)}
              >
                <Icon name="dragHandle" className="h-6 w-6" />
              </button>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
