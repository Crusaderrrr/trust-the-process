import { useMemo, useState } from 'react';
import Icon from '../../components/Icon';
import Sheet from '../../components/Sheet';
import { Button } from 'glisse';
import type { MuscleGroup } from '../../domain/exercises';
import ExerciseList from './ExerciseList';
import NewExerciseSheet from './NewExerciseSheet';
import { t, tn } from '../../i18n';

/** Multi-select picker (or single-select when replacing an exercise). */
export default function ExercisePicker({
  single = false,
  title,
  only,
  libraryOnly = false,
  onDone,
  onClose,
}: {
  single?: boolean;
  title?: string;
  /** Only offer these muscle groups (template slots). */
  only?: MuscleGroup[];
  /** Only built-in exercises that have a catalog entry, with no way to create one. */
  libraryOnly?: boolean;
  onDone: (ids: number[]) => void;
  onClose: () => void;
}) {
  const [selected, setSelected] = useState<number[]>([]);
  const [creating, setCreating] = useState(false);
  // What was picked: the sheet slides away first and hands it over once it's gone, so the new
  // exercise cards don't render while it moves (and it doesn't just vanish).
  const [picked, setPicked] = useState<number[] | null>(null);
  const selectedSet = useMemo(() => new Set(selected), [selected]);

  const toggle = (id: number) => {
    if (single) return setPicked([id]);
    setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  };

  return (
    <Sheet
      title={title ?? (single ? t('picker.replace') : t('picker.add'))}
      onClose={() => (picked ? onDone(picked) : onClose())}
      closed={picked !== null}
      full
    >
      {!libraryOnly && (
        <button className="mb-3 inline-flex shrink-0 items-center gap-1 self-start text-sm font-medium text-green-500" onClick={() => setCreating(true)}>
          <Icon name="add" className="h-5 w-5" />
          {t('exercise.new')}
        </button>
      )}
      {/* Fills the sheet down to the Add button; the list scrolls inside it (ExerciseList `flat`). */}
      <div className="flex min-h-0 flex-1 flex-col">
        <ExerciseList flat only={only} libraryOnly={libraryOnly} selected={selectedSet} onPick={(e) => toggle(e.id)} />
      </div>
      {!single && (
        <Button size="lg" variant="filled" className="mt-3 w-full shrink-0" disabled={!selected.length} icon={<Icon name="add" />} onClick={() => setPicked(selected)}>
          {selected.length ? tn(selected.length, 'picker.addN') : t('picker.add')}
        </Button>
      )}
      {creating && <NewExerciseSheet onClose={() => setCreating(false)} onCreated={(id) => toggle(id)} />}
    </Sheet>
  );
}
