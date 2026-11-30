-- Profile picture: a small JPEG data URL, shrunk by the client.
ALTER TABLE user_settings ADD COLUMN avatar text;
