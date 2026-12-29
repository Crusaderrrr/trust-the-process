// Every feature the app explains, once. The welcome, the hints, the Guide page and "What's new" all read
// from here. A new feature: add an entry, its `guide.<id>.title` / `.body` in both languages, an id in
// GuideId, and its icon and preview (features/guide; the types insist). It then shows as new to everyone already welcomed.

export type GuideGroup = 'basics' | 'yours' | 'progress';
export type GuideId =
  | 'log' | 'rest' | 'history' | 'data'
  | 'templates' | 'programs' | 'grips' | 'own' | 'themes'
  | 'records' | 'reports' | 'muscles' | 'ai';
/** Features that also explain themselves where they are, once (`guide.hint.<id>`). */
export type HintId = 'programs' | 'own' | 'grips' | 'reports';

export type GuideEntry = {
  id: GuideId;
  group: GuideGroup;
  /** The screen the Guide's "Open" button goes to. */
  to?: string;
};

export const GUIDE_GROUPS: GuideGroup[] = ['basics', 'yours', 'progress'];

export const GUIDE: GuideEntry[] = [
  { id: 'log', group: 'basics', to: '/' },
  { id: 'rest', group: 'basics' },
  { id: 'history', group: 'basics', to: '/history' },
  { id: 'data', group: 'basics', to: '/settings' },
  { id: 'templates', group: 'yours', to: '/programs' },
  { id: 'programs', group: 'yours', to: '/programs' },
  { id: 'grips', group: 'yours' },
  { id: 'own', group: 'yours', to: '/exercises' },
  { id: 'themes', group: 'yours', to: '/settings' },
  { id: 'records', group: 'progress', to: '/progress' },
  { id: 'reports', group: 'progress', to: '/progress/reports' },
  { id: 'muscles', group: 'progress', to: '/progress' },
  { id: 'ai', group: 'progress', to: '/settings' },
];

// What an account has seen: the welcome, hints ('hint:<id>') and announced features ('new:<id>').
export const WELCOME = 'welcome';
export const hintKey = (id: string) => `hint:${id}`;
const newsKey = (id: GuideId) => `new:${id}`;

/** Marked when the welcome closes: what exists by then is not news. */
export const introKeys = () => [WELCOME, ...GUIDE.map((e) => newsKey(e.id))];

export const pendingNews = (seen: ReadonlySet<string>) =>
  seen.has(WELCOME) ? GUIDE.filter((e) => !seen.has(newsKey(e.id))) : [];
