import { useState } from 'react';
import ExerciseThumb from '../../components/ExerciseThumb';
import GripIcon from '../../components/GripIcon';
import Icon from '../../components/Icon';
import Sheet from '../../components/Sheet';
import { Button, Input, SegmentedControl } from 'glisse';
import { Chip, SectionTitle } from '../../components/ui';
import {
  createExercise,
  EQUIPMENT,
  GRIP_SETS,
  GRIPS,
  MUSCLE_GROUPS,
  type Equipment,
  type Grip,
  type GripSet,
  type MuscleGroup,
} from '../../repositories/exercises';
import { photoToDataUrl } from './photo';
import { t } from '../../i18n';

export default function NewExerciseSheet({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated?: (id: number) => void;
}) {
  const [name, setName] = useState('');
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup>('chest');
  const [equipment, setEquipment] = useState<Equipment>('barbell');
  const [gripsOn, setGripsOn] = useState(false);
  const [grips, setGrips] = useState<Grip[]>([]);
  const [image, setImage] = useState<string | null>(null);
  const [error, setError] = useState('');

  const withGrips = gripsOn && muscleGroup !== 'cardio';
  const toggleGrip = (grip: Grip) =>
    // kept in the app's usual order, whatever order they were tapped in
    setGrips((chosen) => GRIPS.filter((g) => (g === grip ? !chosen.includes(g) : chosen.includes(g))));

  const save = async () => {
    try {
      const id = await createExercise({ name, muscleGroup, equipment, image, grips: withGrips ? grips : null });
      onCreated?.(id);
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <Sheet title={t('exercise.new')} onClose={onClose}>
      <div className="flex flex-col gap-4 pb-2">
        <div className="flex items-center gap-3">
          <label className="shrink-0" aria-label={t('exercise.addPhoto')}>
            {image ? (
              <ExerciseThumb image={image} muscleGroup={muscleGroup} size={56} />
            ) : (
              <span className="flex h-14 w-14 flex-col items-center justify-center rounded-xl bg-white/[0.06] text-[10px] text-neutral-400">
                <Icon name="camera" className="h-6 w-6" />
                {t('exercise.photo')}
              </span>
            )}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) setImage(await photoToDataUrl(file));
              }}
            />
          </label>
          <Input size="lg" placeholder={t('exercise.name')} value={name} onValueChange={setName} />
        </div>
        <div className="flex flex-col gap-2">
          <SectionTitle>{t('exercise.muscleGroup')}</SectionTitle>
          <div className="flex flex-wrap gap-2">
            {MUSCLE_GROUPS.map((m) => (
              <Chip key={m} on={m === muscleGroup} onClick={() => setMuscleGroup(m)}>
                {t(`muscle.${m}`)}
              </Chip>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-2">
          <SectionTitle>{t('exercise.equipment')}</SectionTitle>
          <div className="flex flex-wrap gap-2">
            {EQUIPMENT.map((m) => (
              <Chip key={m} on={m === equipment} onClick={() => setEquipment(m)}>
                {t(`equipment.${m}`)}
              </Chip>
            ))}
          </div>
        </div>
        {muscleGroup !== 'cardio' && (
          <div className="flex flex-col gap-2">
            <SectionTitle>{t('exercise.grips')}</SectionTitle>
            <SegmentedControl
              items={[
                { value: 'off', label: t('common.off') },
                { value: 'on', label: t('common.on') },
              ]}
              value={gripsOn ? 'on' : 'off'}
              onValueChange={(v) => setGripsOn(v === 'on')}
            />
            {gripsOn &&
              (Object.keys(GRIP_SETS) as GripSet[]).map((set) => (
                <div key={set} className="flex flex-col gap-1.5">
                  <h3 className="px-1 text-sm text-neutral-400">{t(`gripSet.${set}`)}</h3>
                  <div className="flex flex-wrap gap-2">
                    {GRIP_SETS[set].map((g) => (
                      <Chip
                        key={g}
                        on={grips.includes(g)}
                        icon={<GripIcon grip={g} className="h-5 w-5" />}
                        onClick={() => toggleGrip(g)}
                      >
                        {t(`grip.${g}`)}
                      </Chip>
                    ))}
                  </div>
                </div>
              ))}
          </div>
        )}
        {error && <p className="text-sm text-red-400">{error}</p>}
        <Button size="lg" variant="filled" disabled={!name.trim() || (withGrips && !grips.length)} icon={<Icon name="save" />} onClick={save}>
          {t('common.save')}
        </Button>
      </div>
    </Sheet>
  );
}
