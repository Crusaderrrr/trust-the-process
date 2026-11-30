-- Library texts in other languages, made by `cli.js translate-repdb`. Derived from RepDB, so like the
-- catalog itself they live only here, never in git. `source_hash` (of the English) spots stale rows.
CREATE TABLE catalog_translation (
  catalog_id text NOT NULL REFERENCES catalog_exercise (id) ON DELETE CASCADE,
  lang text NOT NULL,
  source_hash text NOT NULL,
  data jsonb NOT NULL,
  PRIMARY KEY (catalog_id, lang)
);
