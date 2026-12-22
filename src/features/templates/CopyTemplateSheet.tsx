import { useState } from 'react';
import Sheet from '../../components/Sheet';
import { GlassCard } from '../../components/ui';
import type { Program, ProgramTemplate } from '../../domain/programs';
import { NO_TEMPLATE_COLOR, slotNames, templateColor, templateHex } from '../../domain/templates';
import { saveTemplate } from '../../repositories/programs';
import { setTemplateColor } from '../../repositories/templates';
import { t } from '../../i18n';

/**
 * Puts a template from another program into `program`. It is a copy with its own id: editing or
 * deleting it leaves the original alone.
 */
export default function CopyTemplateSheet({
  program,
  programs,
  colors,
  onClose,
}: {
  program: Program;
  programs: Program[];
  colors: Record<string, string> | undefined;
  onClose: () => void;
}) {
  const [saving, setSaving] = useState(false);
  const [closed, setClosed] = useState(false);
  const [error, setError] = useState('');

  const add = (source: ProgramTemplate) => {
    setError('');
    setSaving(true); // a second tap would add it twice
    const id = crypto.randomUUID();
    saveTemplate({ id, programId: program.id, name: source.name, slots: source.slots })
      .then(() => {
        // Without a colour of its own, the copy follows the theme too.
        const color = templateHex(source.id, colors);
        if (color !== NO_TEMPLATE_COLOR) return setTemplateColor(id, color);
      })
      .then(
        () => setClosed(true),
        () => {
          setSaving(false);
          setError(t('auth.offline'));
        },
      );
  };

  return (
    <Sheet title={t('tpl.addExisting')} onClose={onClose} closed={closed} full>
      {error && <p className="mb-2 text-center text-sm text-red-400">{error}</p>}
      <div className="scroll-area flex min-h-0 flex-1 flex-col gap-3 *:shrink-0">
        {programs
          .filter((p) => p.id !== program.id && p.templates.length > 0)
          .map((p) => (
            <section key={p.id}>
              <h3 className="mb-1 px-1 text-sm font-medium text-neutral-400">{p.name}</h3>
              <GlassCard>
                <ul className="divide-y divide-ink/[0.06]">
                  {p.templates.map((tpl) => (
                    <li key={tpl.id}>
                      <button className="flex w-full flex-col items-start gap-0.5 px-4 py-3 text-left" disabled={saving} onClick={() => add(tpl)}>
                        <span className="flex items-center gap-2 font-medium">
                          <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: templateColor(tpl.id, colors) }} />
                          {tpl.name}
                        </span>
                        <span className="text-sm text-neutral-400">{slotNames(tpl.slots).join(' · ')}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </GlassCard>
            </section>
          ))}
      </div>
    </Sheet>
  );
}
