-- What an account has seen of the app's guide (welcome, hints, announced features).
-- Accounts that exist already know the app: no welcome for them, and nothing in it is news.
ALTER TABLE user_settings ADD COLUMN guide_seen text[] NOT NULL DEFAULT '{}';
UPDATE user_settings SET guide_seen = ARRAY[
  'welcome', 'new:log', 'new:rest', 'new:history', 'new:data', 'new:templates', 'new:programs',
  'new:grips', 'new:own', 'new:themes', 'new:records', 'new:reports', 'new:muscles', 'new:ai'
];
