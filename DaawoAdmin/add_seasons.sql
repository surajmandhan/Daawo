-- Add seasons JSONB column for multiple season support
ALTER TABLE movies ADD COLUMN IF NOT EXISTS seasons JSONB DEFAULT '[]'::jsonb;

-- Verify
SELECT id, title, category, sub_category, playlist_url, seasons FROM movies WHERE category = 'TV & Series' LIMIT 5;
