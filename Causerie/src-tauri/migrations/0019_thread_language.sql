ALTER TABLE threads ADD COLUMN language TEXT;
UPDATE threads SET language = COALESCE(
    (SELECT NULLIF(TRIM(target_language), '') FROM users WHERE users.id = threads.user_id), 'French');
