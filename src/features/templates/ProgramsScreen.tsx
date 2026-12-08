import { useState } from 'react';
import { Button } from 'glisse';
import { confirmAsync } from '../../components/confirm';
import Icon from '../../components/Icon';
import { BackButton, Collapse, GlassCard, PageHeader } from '../../components/ui';
import { useSidePage } from '../../components/useSidePage';
import type { Program, ProgramTemplate } from '../../domain/programs';
import { slotNames, templateColor } from '../../domain/templates';
import { useDbQuery } from '../../hooks/useDbQuery';
import { deleteProgram, getPrograms, programsOnDevice, saveProgram } from '../../repositories/programs';
import { getTemplateColors } from '../../repositories/templates';
import { t } from '../../i18n';
import CopyTemplateSheet from './CopyTemplateSheet';
import NameForm from './NameForm';
import TemplateEditorSheet from './TemplateEditorSheet';

/**
 * Profile → Workout programs: every program, one of them open to show its templates. Opening one
 * here does not change which program "From template" offers.
 */
export default function ProgramsScreen() {
  const { ref: pageRef, className: slideIn, slideOut } = useSidePage();
  const { programs } = useDbQuery(getPrograms, [], { key: 'programs', initial: programsOnDevice }) ?? programsOnDevice();
  const colors = useDbQuery(getTemplateColors, [], { key: 'template-colors' });
  const [openId, setOpenId] = useState<string | null>(null);
  // `template` absent: a new one.
  const [editing, setEditing] = useState<{ program: Program; template?: ProgramTemplate } | null>(null);
  // The program an existing template is being added to.
  const [copyingTo, setCopyingTo] = useState<string | null>(null);
  const copyTarget = programs.find((p) => p.id === copyingTo);
  // `id` absent: a new program.
  const [form, setForm] = useState<{ id?: string; name: string } | null>(null);
  const [error, setError] = useState('');

  const run = (action: () => Promise<unknown>, then?: () => void) => {
    setError('');
    action().then(then, () => setError(t('auth.offline')));
  };

  const submit = (name: string) => {
    if (!form) return;
    const id = form.id ?? crypto.randomUUID();
    run(
      () => saveProgram(id, name),
      () => {
        setForm(null);
        if (!form.id) setOpenId(id);
      },
    );
  };

  const remove = async (p: Program) => {
    if (await confirmAsync(t('programs.deleteConfirm', { name: p.name }))) run(() => deleteProgram(p.id));
  };

  return (
    <div ref={pageRef} className={`flex flex-col gap-4 ${slideIn}`}>
      <BackButton onBack={slideOut} />
      <PageHeader title={t('programs.pageTitle')} />

      <ul className="flex flex-col gap-3">
        {programs.map((p) => {
          const open = p.id === openId;
          return (
            <li key={p.id}>
              <GlassCard>
                {/* clipped, so the tint keeps the card's corners */}
                <div className="overflow-hidden rounded-3xl">
                  <div className={`flex items-center pr-3 transition-colors duration-300 motion-reduce:transition-none ${open ? 'ui-selected' : ''}`}>
                    <button className="min-w-0 flex-1 px-4 py-3.5 text-left" aria-expanded={open} onClick={() => setOpenId(open ? null : p.id)}>
                      <span className="block truncate font-semibold">{p.name}</span>
                    </button>
                    {p.custom && (
                      <>
                        <button
                          className="flex h-11 w-10 shrink-0 items-center justify-center text-neutral-400"
                          aria-label={t('programs.rename')}
                          onClick={() => setForm({ id: p.id, name: p.name })}
                        >
                          <Icon name="edit" className="h-5 w-5" />
                        </button>
                        <button
                          className="flex h-11 w-10 shrink-0 items-center justify-center text-neutral-400"
                          aria-label={t('common.delete')}
                          onClick={() => void remove(p)}
                        >
                          <Icon name="delete" className="h-5 w-5" />
                        </button>
                      </>
                    )}
                    <Icon
                      name="chevronDown"
                      className={`h-5 w-5 text-neutral-400 transition-transform duration-300 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`}
                    />
                  </div>
                  <Collapse open={open}>
                    <ul className="divide-y divide-white/[0.06]">
                      {p.templates.map((tpl) => (
                        <li key={tpl.id}>
                          <button
                            className="flex w-full flex-col items-start gap-0.5 px-4 py-3 text-left active:bg-white/[0.08]"
                            aria-label={t('tpl.editNamed', { name: tpl.name })}
                            onClick={() => setEditing({ program: p, template: tpl })}
                          >
                            <span className="flex items-center gap-2 font-medium">
                              <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: templateColor(tpl.id, colors) }} />
                              {tpl.name}
                            </span>
                            <span className="text-sm text-neutral-400">{slotNames(tpl.slots).join(' · ')}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                    <button
                      className="flex w-full items-center justify-center gap-2 border-t border-white/[0.06] py-3 text-sm font-medium text-green-500 active:bg-white/[0.08]"
                      onClick={() => setEditing({ program: p })}
                    >
                      <Icon name="add" className="h-5 w-5" />
                      {t('today.createTemplate')}
                    </button>
                    {p.custom && (
                      <button
                        className="flex w-full items-center justify-center gap-2 border-t border-white/[0.06] py-3 text-sm font-medium text-green-500 active:bg-white/[0.08]"
                        onClick={() => setCopyingTo(p.id)}
                      >
                        <Icon name="plan" className="h-5 w-5" />
                        {t('tpl.addExisting')}
                      </button>
                    )}
                  </Collapse>
                </div>
              </GlassCard>
            </li>
          );
        })}
      </ul>

      {error && <p className="text-center text-sm text-red-400">{error}</p>}

      {form ? (
        // keyed: switching which program is renamed starts the form over
        <NameForm key={form.id ?? 'new'} initial={form.name} onSubmit={submit} />
      ) : (
        <Button size="lg" icon={<Icon name="add" className="h-5 w-5" />} onClick={() => setForm({ name: '' })}>
          {t('programs.create')}
        </Button>
      )}

      {copyTarget && <CopyTemplateSheet program={copyTarget} programs={programs} colors={colors} onClose={() => setCopyingTo(null)} />}
      {editing && (
        <TemplateEditorSheet program={editing.program} template={editing.template} colors={colors} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}
