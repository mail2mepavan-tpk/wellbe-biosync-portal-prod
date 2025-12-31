-- AGGRESSIVE CATEGORY CLEANUP
-- Remove Square IDs and consolidate duplicates

-- Step 1: Clean ALL category names with Square IDs in parentheses
UPDATE cafe_categories 
SET name = TRIM(REGEXP_REPLACE(name, '\s*\([A-Z0-9]{20,}\)', '', 'g'))
WHERE name ~ '\([A-Z0-9]{20,}\)';

-- Step 2: Clean comma-separated category lists (keep first part only)
UPDATE cafe_categories 
SET name = TRIM(SPLIT_PART(name, ',', 1))
WHERE name LIKE '%,%';

-- Step 3: Remove duplicate categories (keep oldest by created_at)
DELETE FROM cafe_categories a
WHERE EXISTS (
    SELECT 1 FROM cafe_categories b 
    WHERE a.name = b.name 
    AND a.created_at > b.created_at
);

-- Step 4: Clean up specific problematic categories
UPDATE cafe_categories SET name = 'Smoothies' WHERE name LIKE 'Smoothies%';
UPDATE cafe_categories SET name = 'Wraps' WHERE name LIKE 'Wraps%' OR name LIKE 'Wraps /%';
UPDATE cafe_categories SET name = 'Bagels' WHERE name LIKE 'Bagels%';
UPDATE cafe_categories SET name = 'Pita' WHERE name LIKE 'Pita%';
UPDATE cafe_categories SET name = 'Mini Menu' WHERE name LIKE 'Mini Menu%';
UPDATE cafe_categories SET name = 'Add-Ons' WHERE name LIKE 'Add On%';
UPDATE cafe_categories SET name = 'Grab & Go' WHERE name LIKE 'Grab%';

-- Step 5: Remove duplicates again after name standardization
DELETE FROM cafe_categories a
WHERE EXISTS (
    SELECT 1 FROM cafe_categories b 
    WHERE a.name = b.name 
    AND a.created_at > b.created_at
);

-- Step 6: Update display order to clean sequence
WITH numbered_categories AS (
    SELECT id, ROW_NUMBER() OVER (ORDER BY name) as row_number 
    FROM cafe_categories
)
UPDATE cafe_categories 
SET display_order = numbered_categories.row_number
FROM numbered_categories
WHERE cafe_categories.id = numbered_categories.id;

-- Step 7: Show clean results
SELECT COUNT(*) as total_categories FROM cafe_categories;
SELECT name, COUNT(*) as count FROM cafe_categories GROUP BY name HAVING COUNT(*) > 1;
SELECT 'Category cleanup completed!' as result;