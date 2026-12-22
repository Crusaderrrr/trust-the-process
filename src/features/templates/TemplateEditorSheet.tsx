import { useState } from 'react';
import { Button, Input } from 'glisse';
import { confirmAsync } from '../../components/confirm';
import Icon from '../../components/Icon';
import Sheet from '../../components/Sheet';
import { Chip } from '../../components/ui';
import { MUSCLE_GROUPS } from '../../domain/exercises';
import { BUILTIN_PROGRAMS, findTemplate, type Program, type ProgramTemplate } from '../../domain/programs';
import { addSlot, nextColor, PALETTE, removeSlot, shownColor, slotNames, templateHex, updateSlot, type TemplateSlot } from '../../domain/templates';
import { useDbQuery } from '../../hooks/useDbQuery';
import { useDragOrder } from '../../hooks/useDragOrder';
import { exerciseName } from '../../repositories/exerciseNames';
import { cachedLibrary, listExercises } from '../../repositories/exercises';
import { deleteTemplate, saveTemplate } from '../../repositories/programs';
import { setTemplateColor } from '../../repositories/templates';
import { t } from '../../i18n';
import SectionSheet from './SectionSheet';

const ROW = 56; // px, fixed so the pointer position maps straight to a list index

/** Name and sections of a template; `template` absent creates one in `program`. Nothing is saved until Save. */
export default function TemplateEditorSheet({
  program,
  template,
  colors,
  onClose,
}: {
  program: Program;
  template?: ProgramTemplate;
  colors: Record<string, string> | undefined;
  onClose: () => void;
}) {
  const [name, setName] = useState(template?.name ?? '');
  const [slots, setSlots] = useState<TemplateSlot[]>(template?.slots ?? []);
  const [adding, setAdding] = useState(!template);
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [closed, setClosed] = useState(false);
  const [error, setError] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  // A new template starts on the first colour its program doesn't use yet.
  const color = picked ?? (template ? templateHex(template.id, colors) : nextColor(program.templates.map((tpl) => templateHex(tpl.id, colors))));

  const library = useDbQuery(() => listExercises(), [], { key: 'template-library', initial: () => cachedLibrary(false) }) ?? [];
  const presetName = (slot: TemplateSlot) => {
    const e = library.find((x) => x.id === slot.exerciseId);
    return e && exerciseName(e.name);
  };

  const keys = slots.map((s) => s.key);
  const byKey = new Map(slots.map((s) => [s.key, s]));
  const names = slotNames(slots);
  const { list, dragging, offset, handle } = useDragOrder(keys, ROW, (next) => setSlots(next.map((k) => byKey.get(k)!)));

  const run = (action: () => Promise<unknown>) => {
    setError('');
    action().then(
      () => setClosed(true),
      () => setError(t('auth.offline')),
    );
  };

  const save = () =>
    run(async () => {
      const id = template?.id ?? crypto.randomUUID();
      // Only the colour changed: saving the template too would mark a built-in as customized.
      if (!unchanged) {
        // A built-in keeps following the UI language unless it was really renamed.
        const builtInName = template?.builtIn ? findTemplate(BUILTIN_PROGRAMS, id)!.name : undefined;
        const typed = name.trim();
        await saveTemplate({ id, programId: program.id, name: typed === builtInName ? '' : typed, slots });
      }
      if (!template || picked) await setTemplateColor(id, color);
    });

  const unchanged = template && name === template.name && JSON.stringify(slots) === JSON.stringify(template.slots);
  const valid = slots.length > 0 && (name.trim() !== '' || template?.builtIn === true);

  const remove = async (question: string) => {
    if (await confirmAsync(question)) run(() => deleteTemplate(template!.id));
  };

  const editing = editingKey === null ? undefined : byKey.get(editingKey);

  return (
    <>
      <Sheet title={template ? t('tpl.edit') : t('tpl.new')} onClose={onClose} closed={closed} full>
        <div className="scroll-area flex min-h-0 flex-1 flex-col gap-3 *:shrink-0">
          <Input size="lg" maxLength={60} placeholder={t('tpl.name')} aria-label={t('tpl.name')} value={name} onValueChange={setName} />

          <div role="group" aria-label={t('tpl.colour')} className="flex flex-wrap justify-center gap-3 py-1">
            {PALETTE.map((c) => (
              <button
                key={c}
                aria-label={t('tpl.useColour', { c })}
                aria-pressed={color === c}
                className={`h-7 w-7 rounded-full ${color === c ? 'ring-2 ring-ink ring-offset-2 ring-offset-neutral-900' : ''}`}
                style={{ background: shownColor(c) }}
                onClick={() => setPicked(c)}
              />
            ))}
          </div>

          <ul ref={list} className="relative" style={{ height: slots.length * ROW }}>
            {slots.map((slot, i) => (
              <li
                key={slot.key}
                className={`absolute inset-x-0 flex items-center gap-1 rounded-xl pr-1 pl-4 ${
                  dragging === slot.key ? 'z-10 bg-neutral-700 shadow-xl shadow-black/50' : 'bg-neutral-800 transition-transform'
                }`}
                style={{ top: 0, height: ROW - 8, transform: `translateY(${offset(slot.key, i)}px)` }}
              >
                <button className="h-full min-w-0 flex-1 text-left" onClick={() => setEditingKey(slot.key)}>
                  <span className="block truncate leading-tight font-medium">{names[i]}</span>
                  {presetName(slot) && <span className="block truncate text-xs text-neutral-400">{presetName(slot)}</span>}
                </button>
                <button
                  className="flex h-10 w-10 items-center justify-center text-neutral-500"
                  aria-label={t('tpl.removeSection', { name: names[i]! })}
                  onClick={() => setSlots(removeSlot(slots, slot.key))}
                >
                  <Icon name="close" className="h-5 w-5" />
                </button>
                <button
                  className="flex h-10 w-10 touch-none items-center justify-center text-neutral-400"
                  aria-label={t('editor.drag', { name: names[i]! })}
                  {...handle(slot.key, i)}
                >
                  <Icon name="dragHandle" className="h-6 w-6" />
                </button>
              </li>
            ))}
          </ul>

          <Button size="lg" icon={<Icon name="add" className="h-5 w-5" />} aria-expanded={adding} onClick={() => setAdding(!adding)}>
            {t('tpl.addSection')}
          </Button>
          {adding && (
            <div className="flex flex-wrap justify-center gap-2">
              {MUSCLE_GROUPS.map((muscle) => (
                <Chip key={muscle} on={false} disabled={slots.length >= 30} onClick={() => setSlots(addSlot(slots, muscle))}>
                  {t(`muscle.${muscle}`)}
                </Chip>
              ))}
            </div>
          )}

          {template?.customized && (
            <Button size="lg" onClick={() => void remove(t('tpl.resetConfirm'))}>
              {t('tpl.reset')}
            </Button>
          )}
          {template && !template.builtIn && (
            <Button size="lg" destructive icon={<Icon name="delete" className="h-5 w-5" />} onClick={() => void remove(t('tpl.deleteConfirm', { name: template.name }))}>
              {t('tpl.delete')}
            </Button>
          )}
        </div>

        {error && <p className="mt-2 text-center text-sm text-red-400">{error}</p>}
        {slots.length === 0 && <p className="mt-2 text-center text-sm text-neutral-500">{t('tpl.noSections')}</p>}
        <Button size="lg" variant="filled" className="mt-3 w-full shrink-0" disabled={!valid} onClick={unchanged && !picked ? () => setClosed(true) : save}>
          {t('common.save')}
        </Button>
      </Sheet>
      {editing && (
        <SectionSheet
          slot={editing}
          shownName={names[keys.indexOf(editing.key)]!}
          library={library}
          onSave={(muscles, label, exerciseId) => setSlots(updateSlot(slots, editing.key, muscles, label, exerciseId))}
          onClose={() => setEditingKey(null)}
        />
      )}
    </>
  );
}
