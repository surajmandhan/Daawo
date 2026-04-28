-- Add playlist_url column for TV shows
ALTER TABLE movies 
ADD COLUMN IF NOT EXISTS playlist_url TEXT;

-- Verify
SELECT id, title, category, sub_category, youtube_url, playlist_url FROM movies LIMIT 5;
