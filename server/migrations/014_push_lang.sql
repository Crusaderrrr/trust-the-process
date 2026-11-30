-- Language of the "time's up" push: the device's UI language, sent when it subscribes.
ALTER TABLE push_subscription ADD COLUMN lang text NOT NULL DEFAULT 'en';
