-- A template section can take exercises from several muscle groups: `muscle` becomes `muscles`.
UPDATE workout_template SET slots = (
  SELECT jsonb_agg((s - 'muscle') || jsonb_build_object('muscles', jsonb_build_array(s -> 'muscle')) ORDER BY i)
  FROM jsonb_array_elements(slots) WITH ORDINALITY AS e(s, i)
);
