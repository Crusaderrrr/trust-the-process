/**
 * Themes are CSS variables under `[data-theme='<id>']`; the looks that use them are in glass.css and
 * index.css, so components don't know which theme is on. New theme: add `<id>.css` with every variable
 * (themes.test.ts checks), import it in index.css, list it here and name it in i18n (`theme.<id>`).
 * The choice is per device (localStorage).
 */
export const THEMES = [
  // themeColor: the page colour, for the browser's own bars. scheme: Glisse's light/dark switch.
  // pill: its button in Settings, in its own colours whichever theme is on (themes.test.ts checks them).
  { id: 'original', scheme: 'dark', themeColor: '#0a0c0a', pill: { surface: '#1c2420', text: '#ffffff', accent: '#c8ff4d', onAccent: '#0a0c0a' } },
  { id: 'amber', scheme: 'dark', themeColor: '#0c0906', pill: { surface: '#231a12', text: '#ffffff', accent: '#ffb23f', onAccent: '#0c0906' } },
  { id: 'terracotta', scheme: 'light', themeColor: '#f3ece4', pill: { surface: '#eadfd4', text: '#2b211c', accent: '#c0502a', onAccent: '#ffffff' } },
  { id: 'midnight', scheme: 'dark', themeColor: '#0b1020', pill: { surface: '#161e33', text: '#ffffff', accent: '#5ab2ff', onAccent: '#06101f' } },
  { id: 'snow', scheme: 'light', themeColor: '#f4f6fa', pill: { surface: '#e6eaf2', text: '#141b2b', accent: '#2457e6', onAccent: '#ffffff' } },
  { id: 'mono', scheme: 'dark', themeColor: '#000000', pill: { surface: '#141414', text: '#ffffff', accent: '#f2f2f2', onAccent: '#000000' } },
  { id: 'plum', scheme: 'dark', themeColor: '#100b18', pill: { surface: '#1e1629', text: '#ffffff', accent: '#b794f6', onAccent: '#140a24' } },
] as const;

export type ThemeId = (typeof THEMES)[number]['id'];

const KEY = 'theme';
const DEFAULT: ThemeId = 'mono';

export function getTheme(): ThemeId {
  try {
    const saved = localStorage.getItem(KEY);
    return THEMES.find((t) => t.id === saved)?.id ?? DEFAULT;
  } catch {
    return DEFAULT; // storage blocked
  }
}

/** Puts a theme on the page without choosing it: the login screen is always Mono. */
export function showTheme(id: ThemeId) {
  const { scheme, themeColor } = THEMES.find((t) => t.id === id)!;
  document.documentElement.dataset.theme = id;
  document.body.dataset.theme = scheme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', themeColor);
}

export function applyTheme(id: ThemeId) {
  showTheme(id);
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // still applied for this visit
  }
}
