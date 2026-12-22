import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { AUTO_COLORS } from '../domain/templates';
import { THEMES } from '.';

/** `--name: value` pairs of a stylesheet (all of them: a theme file is one block). */
const variables = (css: string) =>
  Object.fromEntries([...css.matchAll(/^\s*(--[a-z0-9-]+):\s*([^;]+);/gm)].map((m) => [m[1]!, m[2]!]));
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

// Original is the default palette (@theme in index.css) plus its own file.
const palette = variables(/@theme static \{([\s\S]*?)\n\}/.exec(read('../index.css'))![1]!);
const original = { ...palette, ...variables(read('./original.css')) };
const themes: { id: string; own: Record<string, string> }[] = THEMES.map(({ id }) => ({
  id,
  own: id === 'original' ? original : variables(read(`./${id}.css`)),
}));

test('every theme sets every variable', () => {
  for (const { id, own } of themes) expect(Object.keys(own), id).toEqual(expect.arrayContaining(Object.keys(original)));
});

/** WCAG relative luminance of a `#rgb` / `#rrggbb` colour. */
function luminance(hex: string) {
  const full = hex.length === 4 ? hex.replace(/[0-9a-f]/gi, '$&$&') : hex;
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(full.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};

test('text stays readable', () => {
  const pairs = [
    ['--color-neutral-100', '--color-neutral-950'],
    ['--color-neutral-400', '--color-neutral-950'],
    ['--color-green-500', '--color-neutral-950'],
    ['--color-on-accent', '--color-green-400'],
    ['--color-on-accent', '--color-green-500'],
    ['--color-on-accent', '--accent-end'],
  ] as const;
  for (const { id, own } of themes) {
    for (const [text, back] of pairs) expect(contrast(own[text]!, own[back]!), `${id}: ${text} on ${back}`).toBeGreaterThanOrEqual(4.5);
  }
});

/** Hue angle of a `#rrggbb` colour, in degrees. */
function hue(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
  return ((Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b) * 180) / Math.PI + 360) % 360;
}

test('automatic template colours stay clear of every accent', () => {
  for (const { id, own } of themes) {
    const accent = own['--color-green-400']!;
    const drawn = AUTO_COLORS.map((color, i) => own[`--template-${i + 1}`] ?? color);
    expect(new Set(drawn).size, id).toBe(drawn.length);
    if (/^#(..)\1\1$/.test(accent)) continue; // a grey accent has no hue to clash with
    for (const color of drawn) {
      const apart = Math.abs(hue(color) - hue(accent));
      expect(Math.min(apart, 360 - apart), `${id}: ${color}`).toBeGreaterThanOrEqual(40);
    }
  }
});

test('the Settings pills wear their theme colours', () => {
  for (const [i, { id, own }] of themes.entries()) {
    const { surface, accent, onAccent } = THEMES[i]!.pill;
    expect([surface, accent, onAccent], id).toEqual([own['--color-neutral-800'], own['--color-green-400'], own['--color-on-accent']]);
  }
});
