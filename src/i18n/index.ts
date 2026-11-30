import { en } from './en';
import { ru } from './ru';

/**
 * UI text. The language is chosen per device (localStorage) and fixed for the page's lifetime:
 * changing it reloads the app, so `t()` needs no React context. First visit: the browser's language.
 */
export const LANGUAGES = [
  { id: 'en', name: 'English' },
  { id: 'ru', name: 'Русский' },
] as const;
export type Lang = (typeof LANGUAGES)[number]['id'];
export type Key = keyof typeof en;

const DICTS: Record<Lang, Partial<Record<string, string>>> = { en, ru };
const KEY = 'lang';

export function getLang(): Lang {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'en' || saved === 'ru') return saved;
  } catch {
    // storage blocked
  }
  // Only a browser picks by its language; tests and Node stay English.
  return typeof window !== 'undefined' && navigator.language.toLowerCase().startsWith('ru') ? 'ru' : 'en';
}

const lang = getLang();

export function setLang(id: Lang) {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    return; // can't be remembered, so a reload would just switch back
  }
  location.reload();
}

/** `t('key', { name: 'x' })` fills `{name}`; a key missing in this language falls back to English. */
export function t(key: Key, params?: Record<string, string | number>): string {
  return fill(DICTS[lang][key] ?? en[key], params);
}

const plurals = new Intl.PluralRules(lang);
/** Plural text: `key_one` / `key_few` / `key_many` / `key_other` by the number; `{n}` is the number. */
export function tn(n: number, key: string, params?: Record<string, string | number>): string {
  const text = DICTS[lang][`${key}_${plurals.select(n)}`] ?? DICTS[lang][`${key}_other`] ?? key;
  return fill(text, { n, ...params });
}

/** For `toLocaleDateString` and friends. */
export const dateLocale = (): string => (lang === 'ru' ? 'ru-RU' : 'en-GB');

/** Dictionary lookup for keys built at runtime (server error codes); undefined if there is none. */
export const tMaybe = (key: string): string | undefined => DICTS[lang][key] ?? (en as Partial<Record<string, string>>)[key];

function fill(text: string, params?: Record<string, string | number>): string {
  return params ? text.replace(/\{(\w+)\}/g, (m, p: string) => (p in params ? String(params[p]) : m)) : text;
}

export { lang };
