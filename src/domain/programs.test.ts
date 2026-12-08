import { describe, expect, it } from 'vitest';
import { activeProgram, BUILTIN_PROGRAMS, findTemplate, mergePrograms } from './programs';
import { NO_TEMPLATE_COLOR, slotNames, templateColor } from './templates';

const all = BUILTIN_PROGRAMS.flatMap((p) => p.templates);

describe('built-in programs', () => {
  it('have unique ids, unique section keys and a default colour each', () => {
    expect(new Set(all.map((t) => t.id)).size).toBe(all.length);
    for (const t of all) {
      expect(new Set(t.slots.map((s) => s.key)).size).toBe(t.slots.length);
      expect(templateColor(t.id)).not.toBe(NO_TEMPLATE_COLOR);
    }
  });

  it('keep the original Upper template and its section keys', () => {
    const upper = findTemplate(BUILTIN_PROGRAMS, 'upper')!;
    expect(upper.slots.map((s) => s.key)).toEqual(['chest1', 'back1', 'chest2', 'back2', 'triceps', 'biceps']);
    expect(slotNames(upper.slots)).toEqual(['Chest 1', 'Back 1', 'Chest 2', 'Back 2', 'Triceps', 'Biceps']);
  });

  it('full body is a single template', () => {
    expect(BUILTIN_PROGRAMS.find((p) => p.id === 'fb')!.templates).toHaveLength(1);
  });
});

describe('mergePrograms', () => {
  const slots = [{ key: 'core1', muscles: ['core' as const] }];
  const merged = mergePrograms(
    BUILTIN_PROGRAMS,
    [{ id: 'mine', name: 'Mine' }],
    [
      { id: 'upper', programId: 'ul', name: '', slots },
      { id: 'extra', programId: 'ppl', name: 'Extra', slots },
      { id: 'own', programId: 'mine', name: 'Own', slots },
    ],
  );

  it('overrides a built-in, keeping its name when none was given', () => {
    const upper = findTemplate(merged, 'upper')!;
    expect(upper).toMatchObject({ name: 'Upper body', slots, builtIn: true, customized: true });
    expect(findTemplate(merged, 'lower')!.customized).toBe(false);
    expect(findTemplate(BUILTIN_PROGRAMS, 'upper')!.slots).toHaveLength(6);
  });

  it('appends new templates to built-in and user programs', () => {
    expect(merged.find((p) => p.id === 'ppl')!.templates.map((t) => t.id)).toEqual(['ppl.push', 'ppl.pull', 'ppl.legs', 'extra']);
    expect(merged.at(-1)).toMatchObject({ id: 'mine', custom: true });
    expect(merged.at(-1)!.templates.map((t) => t.id)).toEqual(['own']);
  });

  it('activeProgram falls back to the default', () => {
    expect(activeProgram(merged, 'mine').id).toBe('mine');
    expect(activeProgram(merged, 'deleted').id).toBe('ul');
    expect(activeProgram(merged, null).id).toBe('ul');
  });
});
