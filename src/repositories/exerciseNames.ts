// Exercise names stay stored (and exported, and matched on import) in English; this only changes what is
// shown. Names: the starter library's own list, plus the library translations from the server.
import { api } from '../api/client';
import { lang } from '../i18n';
import { STARTER_NAMES } from '../i18n/starterNames';

const KEY = 'ttp:exerciseNames:ru';

function cached(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Record<string, string>;
  } catch {
    return {};
  }
}

let names: Record<string, string> = lang === 'ru' ? { ...cached(), ...STARTER_NAMES } : {};

/** The name to show; a name without a translation (the user's own) is shown as typed. */
export const exerciseName = (name: string): string => names[name] ?? name;

/** Refreshes the translated names; true if there is something to re-render. */
export async function loadExerciseNames(): Promise<boolean> {
  if (lang !== 'ru') return false;
  try {
    const fetched = await api<Record<string, string>>('GET', '/catalog/names?lang=ru');
    names = { ...fetched, ...STARTER_NAMES };
    localStorage.setItem(KEY, JSON.stringify(fetched));
    return true;
  } catch {
    return false; // offline: keep what the device has
  }
}
