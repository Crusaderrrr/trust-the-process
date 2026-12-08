import { useState, type FormEvent } from 'react';
import { Button, Input } from 'glisse';
import { t } from '../../i18n';

/** Names a new program or renames one. */
export default function NameForm({ initial = '', onSubmit }: { initial?: string; onSubmit: (name: string) => void }) {
  const [name, setName] = useState(initial);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim()) onSubmit(name.trim());
  };
  return (
    <form className="mt-3 flex flex-col gap-2" onSubmit={submit}>
      <Input size="lg" autoFocus maxLength={60} placeholder={t('programs.name')} value={name} onValueChange={setName} />
      <Button size="lg" variant="filled" type="submit" disabled={!name.trim()}>
        {t('common.save')}
      </Button>
    </form>
  );
}
