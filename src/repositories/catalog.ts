import { api } from '../api/client';
import type { CatalogEntry } from '../domain/catalog';
import { lang } from '../i18n';

/** Instructions and pictures of a catalog exercise; null when offline and not seen before. */
export const getCatalogEntry = (id: string) => api<CatalogEntry>('GET', `/catalog/${id}?lang=${lang}`).catch(() => null);
