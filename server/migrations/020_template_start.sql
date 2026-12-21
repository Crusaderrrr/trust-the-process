-- What a workout started from a template begins with: empty sections, the exercises of the last
-- workout with that template, or the ones predefined in the template (slots[].exerciseId).
ALTER TABLE user_settings ADD COLUMN template_start text NOT NULL DEFAULT 'sections'
  CHECK (template_start IN ('sections', 'last', 'preset'));
