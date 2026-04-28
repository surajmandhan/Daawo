-- Step 1: Add category columns to movies table
ALTER TABLE movies 
ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'Movies',
ADD COLUMN IF NOT EXISTS sub_category TEXT DEFAULT 'Hollywood';

-- Step 2: Add a check constraint for valid categories
ALTER TABLE movies DROP CONSTRAINT IF EXISTS movies_category_check;
ALTER TABLE movies ADD CONSTRAINT movies_category_check 
  CHECK (category IN ('Movies', 'TV & Series'));

-- Verify columns added
SELECT id, title, category, sub_category FROM movies LIMIT 5;
