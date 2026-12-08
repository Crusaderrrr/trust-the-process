import { useState, type FormEvent } from 'react';
import { Button, Input } from 'glisse';
import { confirmAsync } from '../../components/confirm';
import Icon from '../../components/Icon';
import Sheet from '../../components/Sheet';
import { GlassCard } from '../../components/ui';
import type { Program } from '../../domain/programs';
import { deleteProgram, saveProgram, setActiveProgram } from '../../repositories/programs';
import { t } from '../../i18n';

/** Picks the program whose templates "From template" offers; creates, renames and deletes the user's own. */
export default function ProgramSheet({ programs, activeId, onClose }: { programs: Program[]; activeId: string; onClose: () => void }) {
  // `id` absent: a new program.
  const [form, setForm] = useState<{ id?: string; name: string } | null>(null);
  const [closed, setClosed] = useState(false);
  const [error, setError] = useState('');

  const run = (action: () => Promise<unknown>, then?: () => void) => {
    setError('');
    action().then(then, () => setError(t('auth.offline')));
  };

  const pick = (id: string) => run(() => setActiveProgram(id), () => setClosed(true));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const name = form?.name.trim();
    if (!form || !name) return;
    const id = form.id ?? crypto.randomUUID();
    run(
      async () => {
        await saveProgram(id, name);
        if (!form.id) await setActiveProgram(id);
      },
      () => (form.id ? setForm(null) : setClosed(true)),
    );
  };

  const remove = async (p: Program) => {
    if (await confirmAsync(t('programs.deleteConfirm', { name: p.name }))) run(() => deleteProgram(p.id));
  };

  return (
    <Sheet title={t('programs.title')} onClose={onClose} closed={closed} solid>
      <GlassCard>
        <ul className="divide-y divide-white/[0.06]">
          {programs.map((p) => (
            <li key={p.id} className="flex items-center pr-2">
              <button className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 text-left" aria-pressed={p.id === activeId} onClick={() => pick(p.id)}>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{p.name}</span>
                  <span className="block truncate text-sm text-neutral-400">{p.templates.map((tpl) => tpl.name).join(' · ')}</span>
                </span>
                {p.id === activeId && <Icon name="check" className="h-5 w-5 text-green-500" />}
              </button>
              {p.custom && (
                <>
                  <button
                    className="flex h-12 w-10 shrink-0 items-center justify-center text-neutral-400"
                    aria-label={t('programs.rename')}
                    onClick={() => setForm({ id: p.id, name: p.name })}
                  >
                    <Icon name="edit" className="h-5 w-5" />
                  </button>
                  <button
                    className="flex h-12 w-10 shrink-0 items-center justify-center text-neutral-400"
                    aria-label={t('common.delete')}
                    onClick={() => void remove(p)}
                  >
                    <Icon name="delete" className="h-5 w-5" />
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      </GlassCard>

      {error && <p className="mt-2 text-center text-sm text-red-400">{error}</p>}

      {form ? (
        <form className="mt-3 flex flex-col gap-2" onSubmit={submit}>
          <Input size="lg" autoFocus maxLength={60} placeholder={t('programs.name')} value={form.name} onValueChange={(name) => setForm({ ...form, name })} />
          <Button size="lg" variant="filled" type="submit" disabled={!form.name.trim()}>
            {t('common.save')}
          </Button>
        </form>
      ) : (
        <Button size="lg" className="mt-3" icon={<Icon name="add" className="h-5 w-5" />} onClick={() => setForm({ name: '' })}>
          {t('programs.create')}
        </Button>
      )}
    </Sheet>
  );
}
