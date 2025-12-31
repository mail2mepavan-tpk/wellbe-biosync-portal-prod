-- CRITICAL DATABASE FIX FOR CAFÉ SYSTEM
-- Fixes API compatibility and category cleanup
-- Execute in Supabase SQL Editor

-- Step 1: Add missing display_order column to cafe_categories
ALTER TABLE cafe_categories ADD COLUMN IF NOT EXISTS display_order INTEGER;

-- Step 2: Copy data from sort_index to display_order
UPDATE cafe_categories SET display_order = sort_index WHERE display_order IS NULL;

-- Step 3: Clean up malformed category names (remove Square IDs)
UPDATE cafe_categories 
SET name = TRIM(SPLIT_PART(name, '(', 1))
WHERE name LIKE '%(%' AND LENGTH(name) > 50;

-- Step 4: Remove duplicate categories (keep the first one)
DELETE FROM cafe_categories 
WHERE id NOT IN (
    SELECT MIN(id) 
    FROM cafe_categories 
    GROUP BY name
);

-- Step 5: Update display_order to proper sequence
UPDATE cafe_categories 
SET display_order = row_number 
FROM (
    SELECT id, ROW_NUMBER() OVER (ORDER BY name) as row_number 
    FROM cafe_categories
) AS numbered
WHERE cafe_categories.id = numbered.id;

-- Step 6: Verify results
SELECT COUNT(*) as category_count, 
       COUNT(DISTINCT name) as unique_names,
       MAX(display_order) as max_order
FROM cafe_categories;

-- Success message
SELECT 'Database fix completed successfully!' as result;