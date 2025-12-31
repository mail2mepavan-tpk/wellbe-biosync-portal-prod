-- Fix marketing_ideas category constraint
-- Run this in Supabase SQL Editor if you still get category errors

-- Option 1: See current constraint
SELECT 
    conname AS constraint_name,
    pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conrelid = 'marketing_ideas'::regclass
AND conname LIKE '%category%';

-- Option 2: Drop the constraint (allows any category)
-- Uncomment the next line to remove the restriction
-- ALTER TABLE marketing_ideas DROP CONSTRAINT IF EXISTS marketing_ideas_category_check;

-- Option 3: Update the constraint to match the form
-- This allows the categories we're using in the frontend
ALTER TABLE marketing_ideas DROP CONSTRAINT IF EXISTS marketing_ideas_category_check;
ALTER TABLE marketing_ideas ADD CONSTRAINT marketing_ideas_category_check 
CHECK (category IN ('campaign', 'social', 'event', 'product', 'process', 'partnership', 'other'));

-- Test that it works
INSERT INTO marketing_ideas (title, description, category, submitted_by)
VALUES ('Test Category Fix', 'Testing all categories work', 'campaign', 'System Test');

-- Check it
SELECT * FROM marketing_ideas WHERE title = 'Test Category Fix';

-- Clean up
DELETE FROM marketing_ideas WHERE title = 'Test Category Fix';

-- Show success
SELECT 'Category constraint fixed! Valid categories: campaign, social, event, product, process, partnership, other' as message;