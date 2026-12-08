import type { MuscleGroup } from './exercises';
import type { Template, TemplateSlot } from './templates';
import { t } from '../i18n';

// A program is a named set of workout templates. The built-ins below can be edited per user: a
// saved template with a built-in's id replaces it for that user (deleting it restores the default).

export type ProgramTemplate = Template & {
  programId: string;
  builtIn: boolean;
  /** A built-in the user has changed. */
  customized: boolean;
};
export type Program = { id: string; name: string; custom: boolean; templates: ProgramTemplate[] };

export type UserProgram = { id: string; name: string };
/** As saved. An empty name on a built-in's override means "keep the built-in name" (follows the UI language). */
export type UserTemplate = { id: string; programId: string; name: string; slots: TemplateSlot[] };

export const DEFAULT_PROGRAM_ID = 'ul';

/** `'chest chest triceps'` → sections with keys chest1, chest2, triceps. */
function slots(spec: string): TemplateSlot[] {
  const muscles = spec.split(' ') as MuscleGroup[];
  const total = (m: MuscleGroup) => muscles.filter((x) => x === m).length;
  return muscles.map((muscle, i) => {
    const n = muscles.slice(0, i + 1).filter((x) => x === muscle).length;
    return { key: total(muscle) > 1 ? `${muscle}${n}` : muscle, muscles: [muscle] };
  });
}

function builtIn(id: string, name: string, templates: [id: string, name: string, spec: string][]): Program {
  return {
    id,
    name,
    custom: false,
    templates: templates.map(([tid, tname, spec]) => ({
      id: tid,
      name: tname,
      slots: slots(spec),
      programId: id,
      builtIn: true,
      customized: false,
    })),
  };
}

// Names are in the UI language, which is fixed for the page's lifetime (i18n).
// The ids `upper` / `lower` predate programs: saved workouts and picked colours refer to them.
export const BUILTIN_PROGRAMS: Program[] = [
  builtIn('ul', t('program.ul'), [
    ['upper', t('template.upper'), 'chest back chest back triceps biceps'],
    ['lower', t('template.lower'), 'legs shoulders legs shoulders legs shoulders'],
  ]),
  builtIn('fb', t('program.fb'), [['fb.full', t('program.fb'), 'legs chest back shoulders legs biceps triceps core']]),
  builtIn('ppl', t('program.ppl'), [
    ['ppl.push', t('template.push'), 'chest chest shoulders shoulders chest triceps triceps'],
    ['ppl.pull', t('template.pull'), 'back back back shoulders biceps biceps'],
    ['ppl.legs', t('template.legs'), 'legs legs legs glutes legs core'],
  ]),
  builtIn('split3', t('program.split3'), [
    ['split3.chest-triceps', t('template.chestTriceps'), 'chest chest chest triceps triceps'],
    ['split3.back-biceps', t('template.backBiceps'), 'back back back biceps biceps'],
    ['split3.legs-shoulders', t('template.legsShoulders'), 'legs legs legs shoulders shoulders'],
  ]),
  builtIn('bro', t('program.bro'), [
    ['bro.chest', t('muscle.chest'), 'chest chest chest chest triceps'],
    ['bro.back', t('muscle.back'), 'back back back back biceps'],
    ['bro.shoulders', t('muscle.shoulders'), 'shoulders shoulders shoulders shoulders core'],
    ['bro.legs', t('template.legs'), 'legs legs legs legs glutes'],
    ['bro.arms', t('template.arms'), 'biceps triceps biceps triceps biceps triceps'],
  ]),
  builtIn('arnold', t('program.arnold'), [
    ['arnold.chest-back', t('template.chestBack'), 'chest back chest back chest back'],
    ['arnold.shoulders-arms', t('template.shouldersArms'), 'shoulders shoulders biceps triceps biceps triceps'],
    ['arnold.legs', t('template.legs'), 'legs legs legs glutes core'],
  ]),
];

/**
 * Built-ins with the user's changes applied, then the user's own programs. A saved template either
 * overrides the built-in with its id or is appended to its program, in the order given.
 */
export function mergePrograms(builtins: Program[], programs: UserProgram[], templates: UserTemplate[]): Program[] {
  const builtinIds = new Set(builtins.flatMap((p) => p.templates.map((tpl) => tpl.id)));
  const byId = new Map(templates.map((tpl) => [tpl.id, tpl]));
  const added = (programId: string): ProgramTemplate[] =>
    templates
      .filter((tpl) => tpl.programId === programId && !builtinIds.has(tpl.id))
      .map((tpl) => ({ ...tpl, builtIn: false, customized: false }));

  return [
    ...builtins.map((p) => ({
      ...p,
      templates: [
        ...p.templates.map((tpl) => {
          const mine = byId.get(tpl.id);
          return mine ? { ...tpl, name: mine.name || tpl.name, slots: mine.slots, customized: true } : tpl;
        }),
        ...added(p.id),
      ],
    })),
    ...programs.map((p) => ({ id: p.id, name: p.name, custom: true, templates: added(p.id) })),
  ];
}

export const findTemplate = (programs: Program[], id: string | null | undefined): ProgramTemplate | undefined =>
  programs.flatMap((p) => p.templates).find((tpl) => tpl.id === id);

/** The chosen program, or the default when none is chosen or the chosen one is gone. */
export const activeProgram = (programs: Program[], id: string | null): Program =>
  programs.find((p) => p.id === id) ?? programs.find((p) => p.id === DEFAULT_PROGRAM_ID)!;
