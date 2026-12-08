import { useState, type FormEvent } from 'react';
import { Button, Input } from 'glisse';
import Sheet from '../../components/Sheet';
import { Chip } from '../../components/ui';
import { MUSCLE_GROUPS, type MuscleGroup } from '../../domain/exercises';
import type { TemplateSlot } from '../../domain/templates';
import { t } from '../../i18n';

/** One section of a template: its label and which muscle's exercises it takes. */
export default function SectionSheet({
  slot,
  onSave,
  onClose,
}: {
  slot: TemplateSlot;
  onSave: (muscle: MuscleGroup, name: string) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(slot.name ?? '');
  const [muscle, setMuscle] = useState(slot.muscle);
  const [closed, setClosed] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSave(muscle, name);
    setClosed(true);
  };

  return (
    <Sheet title={t('tpl.editSection')} onClose={onClose} closed={closed} solid>
      <form className="flex flex-col gap-3" onSubmit={submit}>
        <Input size="lg" maxLength={40} placeholder={t(`muscle.${muscle}`)} aria-label={t('tpl.editSection')} value={name} onValueChange={setName} />
        <div className="flex flex-wrap justify-center gap-2">
          {MUSCLE_GROUPS.map((m) => (
            // type="button": a chip must pick, not submit.
            <Chip key={m} type="button" on={m === muscle} onClick={() => setMuscle(m)}>
              {t(`muscle.${m}`)}
            </Chip>
          ))}
        </div>
        <Button size="lg" variant="filled" type="submit">
          {t('common.save')}
        </Button>
      </form>
    </Sheet>
  );
}
