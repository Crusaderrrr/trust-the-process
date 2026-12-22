/**
 * Themes are CSS variables under `[data-theme='<id>']`; the looks that use them are in glass.css and
 * index.css, so components don't know which theme is on. New theme: add `<id>.css` with every variable
 * (themes.test.ts checks), import it in index.css, list it here and name it in i18n (`theme.<id>`).
 * The choice is per device (localStorage).
 */
export const THEMES = [
  // themeColor: the page colour, for the browser's own bars. scheme: Glisse's light/dark switch.
  { id: 'original', scheme: 'dark', themeColor: '#0a0c0a' },
  { id: 'amber', scheme: 'dark', themeColor: '#0c0906' },
  { id: 'terracotta', scheme: 'light', themeColor: '#f3ece4' },
] as const;

export type ThemeId = (typeof THEMES)[number]['id'];

const KEY = 'theme';

export function getTheme(): ThemeId {
  try {
    const saved = localStorage.getItem(KEY);
    return THEMES.find((t) => t.id === saved)?.id ?? THEMES[0].id;
  } catch {
    return THEMES[0].id; // storage blocked
  }
}

export function applyTheme(id: ThemeId) {
  const { scheme, themeColor } = THEMES.find((t) => t.id === id)!;
  document.documentElement.dataset.theme = id;
  document.body.dataset.theme = scheme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColor);
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // still applied for this visit
  }
}
