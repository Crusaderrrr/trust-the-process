-- How long a workout is expected to last at most; a live workout past it asks whether it is still going.
ALTER TABLE user_settings ADD COLUMN max_workout_minutes integer NOT NULL DEFAULT 240;
