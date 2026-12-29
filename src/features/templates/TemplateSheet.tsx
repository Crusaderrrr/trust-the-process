import { useState } from 'react';
import { Button } from 'glisse';
import Icon from '../../components/Icon';
import Hint from '../guide/Hint';
import Sheet from '../../components/Sheet';
import { GlassCard } from '../../components/ui';
import type { ProgramTemplate } from '../../domain/programs';
import { slotNames, templateColor } from '../../domain/templates';
import { useDbQuery } from '../../hooks/useDbQuery';
import { getPrograms, programsOnDevice } from '../../repositories/programs';
import { getTemplateColors } from '../../repositories/templates';
import { t } from '../../i18n';
import CopyTemplateSheet from './CopyTemplateSheet';
import ProgramSheet from './ProgramSheet';
import TemplateEditorSheet from './TemplateEditorSheet';

/**
 * "From template": the active program's templates, with the way to switch programs and edit them.
 * `pickOnly`: just choosing one (e.g. to apply it to a finished-off workout), so no editing.
 */
export default function TemplateSheet({
  onStart,
  onClose,
  pickOnly = false,
}: {
  onStart: (template: ProgramTemplate) => void;
  onClose: () => void;
  pickOnly?: boolean;
}) {
  const library = useDbQuery(getPrograms, [], { key: 'programs', initial: programsOnDevice }) ?? programsOnDevice();
  const colors = useDbQuery(getTemplateColors, [], { key: 'template-colors' });
  const [choosing, setChoosing] = useState(false);
  const [copying, setCopying] = useState(false);
  // `template` absent: a new one.
  const [editing, setEditing] = useState<{ template?: ProgramTemplate } | null>(null);
  const { programs, active } = library;

  return (
    <>
      <Sheet
        title={active.name}
        onClose={onClose}
        leading={<Button icon={<Icon name="plan" className="h-5 w-5" />} aria-label={t('programs.choose')} onClick={() => setChoosing(true)} />}
      >
        {!pickOnly && <Hint id="programs" className="mb-3" />}
        {active.templates.length === 0 ? (
          <p className="py-6 text-center text-sm text-neutral-500">{t('programs.empty')}</p>
        ) : (
          <GlassCard>
            <ul className="divide-y divide-ink/[0.06]">
              {active.templates.map((tpl) => (
                <li key={tpl.id} className="flex items-center">
                  <button className="flex min-w-0 flex-1 flex-col items-start gap-0.5 py-3 pl-4 text-left" onClick={() => onStart(tpl)}>
                    <span className="flex items-center gap-2 font-medium">
                      <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: templateColor(tpl.id, colors) }} />
                      {tpl.name}
                    </span>
                    <span className="text-sm text-neutral-400">{slotNames(tpl.slots).join(' · ')}</span>
                  </button>
                  {!pickOnly && (
                    <button
                      className="flex h-12 w-12 shrink-0 items-center justify-center text-neutral-400"
                      aria-label={t('tpl.editNamed', { name: tpl.name })}
                      onClick={() => setEditing({ template: tpl })}
                    >
                      <Icon name="edit" className="h-5 w-5" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </GlassCard>
        )}
        {!pickOnly && (
          <Button size="lg" className="mt-3" icon={<Icon name="add" className="h-5 w-5" />} onClick={() => setEditing({})}>
            {t('today.createTemplate')}
          </Button>
        )}
        {!pickOnly && active.custom && (
          <Button size="lg" className="mt-3" icon={<Icon name="plan" className="h-5 w-5" />} onClick={() => setCopying(true)}>
            {t('tpl.addExisting')}
          </Button>
        )}
      </Sheet>

      {choosing && <ProgramSheet programs={programs} activeId={active.id} onClose={() => setChoosing(false)} />}
      {copying && <CopyTemplateSheet program={active} programs={programs} colors={colors} onClose={() => setCopying(false)} />}
      {editing && (
        <TemplateEditorSheet program={active} template={editing.template} colors={colors} onClose={() => setEditing(null)} />
      )}
    </>
  );
}
