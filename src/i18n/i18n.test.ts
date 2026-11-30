import { describe, expect, it } from 'vitest';
import { en } from './en';
import { getLang, t, tn } from './index';
import { ru } from './ru';

const base = (k: string) => k.replace(/_(one|few|many|other)$/, '');
const params = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
const isPlural = (k: string) => /_(one|other)$/.test(k) && `${base(k)}_one` in en && `${base(k)}_other` in en;

describe('dictionaries', () => {
  it('ru has every English key, and no others', () => {
    const enKeys = Object.keys(en);
    expect(enKeys.filter((k) => !(k in ru))).toEqual([]);
    expect(Object.keys(ru).filter((k) => !(k in en) && !(isPlural(`${base(k)}_one`) && /_(few|many)$/.test(k)))).toEqual([]);
  });

  it('ru has every Russian plural form', () => {
    const bases = new Set(Object.keys(en).filter(isPlural).map(base));
    for (const b of bases) for (const form of ['one', 'few', 'many', 'other']) expect(ru, b).toHaveProperty([`${b}_${form}`]);
  });

  it('translations use the same placeholders', () => {
    for (const [k, text] of Object.entries(ru)) {
      const source = (en as Record<string, string>)[k] ?? (en as Record<string, string>)[`${base(k)}_other`]!;
      expect(params(text), k).toEqual(params(source));
    }
  });
});

describe('t / tn', () => {
  it('fills placeholders and picks plural forms (English outside a browser)', () => {
    expect(getLang()).toBe('en');
    expect(t('unit.kgValue', { v: 60 })).toBe('60 kg');
    expect(tn(1, 'history.workouts')).toBe('1 workout');
    expect(tn(5, 'history.workouts')).toBe('5 workouts');
  });

  it('Russian plural rules pick one / few / many', () => {
    const pick = (n: number) => ru[`history.workouts_${new Intl.PluralRules('ru').select(n)}`];
    expect([1, 3, 5, 21].map(pick)).toEqual(['{n} тренировка', '{n} тренировки', '{n} тренировок', '{n} тренировка']);
  });
});
