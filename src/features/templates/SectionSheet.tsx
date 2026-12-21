import { useState, type FormEvent } from 'react';
import { Button, Input } from 'glisse';
import Icon from '../../components/Icon';
import Sheet from '../../components/Sheet';
import { Chip } from '../../components/ui';
import { MUSCLE_GROUPS, type MuscleGroup } from '../../domain/exercises';
import type { TemplateSlot } from '../../domain/templates';
import { exerciseName } from '../../repositories/exerciseNames';
import type { Exercise } from '../../repositories/exercises';
import { t } from '../../i18n';
import ExercisePicker from '../exercises/ExercisePicker';

/** One section of a template: its name, which muscle groups' exercises it takes and its predefined exercise. */
export default function SectionSheet({
  slot,
  shownName,
  library,
  onSave,
  onClose,
}: {
  slot: TemplateSlot;
  /** The name the section goes by now. */
  shownName: string;
  library: Exercise[];
  onSave: (muscles: MuscleGroup[], name: string, exerciseId?: number) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(shownName);
  const [muscles, setMuscles] = useState(slot.muscles);
  const [exerciseId, setExerciseId] = useState(slot.exerciseId);
  const [picking, setPicking] = useState(false);
  const [closed, setClosed] = useState(false);

  const exercise = library.find((e) => e.id === exerciseId);
  const setGroups = (next: MuscleGroup[]) => {
    setMuscles(next);
    if (exercise && !next.includes(exercise.muscleGroup)) setExerciseId(undefined); // no longer fits the section
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSave(muscles, name, exerciseId);
    setClosed(true);
  };

  return (
    <>
    <Sheet title={t('tpl.editSection')} onClose={onClose} closed={closed} solid>
      <form className="flex flex-col gap-3" onSubmit={submit}>
        <Input size="lg" maxLength={40} placeholder={t('tpl.sectionName')} aria-label={t('tpl.sectionName')} value={name} onValueChange={setName} />
        <p className="px-1 text-center text-sm text-neutral-400">{t('tpl.musclesHint')}</p>
        <div className="flex flex-wrap justify-center gap-2">
          {MUSCLE_GROUPS.map((m) => (
            // type="button": a chip must pick, not submit.
            <Chip
              key={m}
              type="button"
              on={muscles.includes(m)}
              onClick={() => setGroups(muscles.includes(m) ? muscles.filter((x) => x !== m) : [...muscles, m])}
            >
              {t(`muscle.${m}`)}
            </Chip>
          ))}
        </div>
        <div className="flex items-center rounded-xl bg-neutral-800">
          <button
            type="button"
            className="flex min-w-0 flex-1 flex-col items-start py-2 pl-4 text-left disabled:opacity-50"
            disabled={!muscles.length}
            onClick={() => setPicking(true)}
          >
            <span className="text-xs text-neutral-400">{t('tpl.exercise')}</span>
            <span className="w-full truncate font-medium">{exercise ? exerciseName(exercise.name) : t('tpl.noExercise')}</span>
          </button>
          {exercise ? (
            <button
              type="button"
              className="flex h-12 w-12 shrink-0 items-center justify-center text-neutral-500"
              aria-label={t('tpl.clearExercise')}
              onClick={() => setExerciseId(undefined)}
            >
              <Icon name="close" className="h-5 w-5" />
            </button>
          ) : (
            <Icon name="add" className="mr-3.5 h-5 w-5 shrink-0 text-green-500" />
          )}
        </div>
        <p className="px-1 text-center text-xs text-neutral-500">{t('tpl.exerciseHint')}</p>
        <Button size="lg" variant="filled" type="submit" disabled={!muscles.length || !name.trim()}>
          {t('common.save')}
        </Button>
      </form>
    </Sheet>
    {picking && (
      <ExercisePicker
        single
        title={name.trim() || shownName}
        only={muscles}
        onClose={() => setPicking(false)}
        onDone={([id]) => {
          setPicking(false);
          setExerciseId(id);
        }}
      />
    )}
    </>
  );
}
