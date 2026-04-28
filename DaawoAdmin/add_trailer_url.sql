-- Add trailer_url column to movies table
ALTER TABLE movies 
ADD COLUMN IF NOT EXISTS trailer_url TEXT;

-- Verify columns
-- SELECT id, title, youtube_url, trailer_url, playlist_url FROM movies LIMIT 1;
