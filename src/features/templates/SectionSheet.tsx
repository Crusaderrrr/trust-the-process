import { useState, type FormEvent } from 'react';
import { Button, Input } from 'glisse';
import Sheet from '../../components/Sheet';
import { Chip } from '../../components/ui';
import { MUSCLE_GROUPS, type MuscleGroup } from '../../domain/exercises';
import type { TemplateSlot } from '../../domain/templates';
import { t } from '../../i18n';

/** One section of a template: its name and which muscle groups' exercises it takes. */
export default function SectionSheet({
  slot,
  shownName,
  onSave,
  onClose,
}: {
  slot: TemplateSlot;
  /** The name the section goes by now. */
  shownName: string;
  onSave: (muscles: MuscleGroup[], name: string) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(shownName);
  const [muscles, setMuscles] = useState(slot.muscles);
  const [closed, setClosed] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSave(muscles, name);
    setClosed(true);
  };

  return (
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
              onClick={() => setMuscles(muscles.includes(m) ? muscles.filter((x) => x !== m) : [...muscles, m])}
            >
              {t(`muscle.${m}`)}
            </Chip>
          ))}
        </div>
        <Button size="lg" variant="filled" type="submit" disabled={!muscles.length || !name.trim()}>
          {t('common.save')}
        </Button>
      </form>
    </Sheet>
  );
}
