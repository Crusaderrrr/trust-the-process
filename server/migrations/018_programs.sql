-- User-made programs and templates. A template's id or program_id may be a built-in one from the
-- client (src/domain/programs.ts): that is how a built-in is overridden or given a new template.
CREATE TABLE program (
  user_id    bigint      NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
  id         text        NOT NULL,
  name       text        NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);
CREATE TABLE workout_template (
  user_id    bigint      NOT NULL REFERENCES app_user(id) ON DELETE CASCADE,
  id         text        NOT NULL,
  program_id text        NOT NULL,
  name       text        NOT NULL, -- '' on an override: keep the built-in name
  slots      jsonb       NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);
ALTER TABLE user_settings ADD COLUMN active_program text;
