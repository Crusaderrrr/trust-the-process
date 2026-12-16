import { useState, type FormEvent } from 'react';
import { Button, Input } from 'glisse';
import Icon from '../../components/Icon';
import Sheet from '../../components/Sheet';
import { t } from '../../i18n';
import { renameExercise } from '../../repositories/exercises';

/** Renames one of the user's own exercises; history stays with it. */
export default function RenameExerciseSheet({ id, initial, onClose }: { id: number; initial: string; onClose: () => void }) {
  const [name, setName] = useState(initial);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next = name.trim();
    if (!next || saving) return;
    setSaving(true);
    setError('');
    try {
      if (next !== initial) await renameExercise(id, next);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setSaving(false);
    }
  };

  return (
    <Sheet title={t('exercise.rename')} onClose={onClose} closed={done}>
      <form className="flex flex-col gap-4 pb-2" onSubmit={submit}>
        <Input size="lg" maxLength={80} placeholder={t('exercise.name')} aria-label={t('exercise.name')} value={name} onValueChange={setName} />
        {error && <p className="text-sm text-red-400">{error}</p>}
        <Button size="lg" variant="filled" type="submit" disabled={!name.trim() || saving} icon={<Icon name="save" />}>
          {t('common.save')}
        </Button>
      </form>
    </Sheet>
  );
}
