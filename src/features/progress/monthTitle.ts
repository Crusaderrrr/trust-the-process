import { parseLocalDate } from '../../domain/dates';
import { dateLocale } from '../../i18n';

/** "November 2026" for `2026-11`. */
export function monthTitle(month: string): string {
  const s = parseLocalDate(`${month}-01`).toLocaleDateString(dateLocale(), { month: 'long', year: 'numeric' });
  return s.charAt(0).toUpperCase() + s.slice(1); // Russian month names are lower case
}
