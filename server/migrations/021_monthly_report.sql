-- The monthly report push, sent on the 1st in each device's own time zone.
-- `tz` is sent when a device subscribes (NULL until it next opens the app);
-- `last_report` is the month (YYYY-MM) it was last told about, so it is told once.
ALTER TABLE push_subscription ADD COLUMN tz text, ADD COLUMN last_report text;
ALTER TABLE user_settings ADD COLUMN monthly_report boolean NOT NULL DEFAULT true;
