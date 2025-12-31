-- CAFÉ DATABASE IMMEDIATE FIX SCRIPT
-- Purpose: Fix API compatibility and clean up malformed data
-- Created: October 23, 2025
-- CRITICAL: Run this before attempting any Square import

-- ===========================================
-- PHASE 1: FIX API COMPATIBILITY ISSUE
-- ===========================================

-- Add missing display_order column to match API expectations
ALTER TABLE cafe_categories ADD COLUMN IF NOT EXISTS display_order INTEGER;

-- Copy sort_index values to display_order
UPDATE cafe_categories 
SET display_order = sort_index 
WHERE display_order IS NULL;

-- ===========================================
-- PHASE 2: CLEAN UP MALFORMED CATEGORY NAMES
-- ===========================================

-- Clean up Smoothies variations
UPDATE cafe_categories 
SET name = 'Smoothies' 
WHERE name LIKE 'Smoothies%' 
  AND name LIKE '%(%';

-- Clean up Hot & Cold Drinks variations
UPDATE cafe_categories 
SET name = 'Hot & Cold Drinks' 
WHERE name LIKE 'Hot & Cold Drinks%' 
  AND name LIKE '%(%';

-- Clean up Bowls variations
UPDATE cafe_categories 
SET name = 'Bowls' 
WHERE name LIKE 'Bowls%' 
  AND name LIKE '%(%';

-- Clean up Bagels variations
UPDATE cafe_categories 
SET name = 'Bagels' 
WHERE name LIKE 'Bagels%' 
  AND name LIKE '%(%';

-- Clean up Salads variations
UPDATE cafe_categories 
SET name = 'Salads' 
WHERE name LIKE 'Salads%' 
  AND name LIKE '%(%';

-- Clean up Wraps variations
UPDATE cafe_categories 
SET name = 'Wraps' 
WHERE name LIKE 'Wraps%' 
  AND name LIKE '%(%';

-- Clean up Combos variations
UPDATE cafe_categories 
SET name = 'Combos' 
WHERE name LIKE 'Combos%' 
  AND name LIKE '%(%';

-- Clean up Juices variations
UPDATE cafe_categories 
SET name = 'Fresh Juices' 
WHERE name LIKE 'Juices%' 
  AND name LIKE '%(%';

-- Clean up Shots variations
UPDATE cafe_categories 
SET name = 'Wellness Shots' 
WHERE name LIKE 'Shots%' 
  AND name LIKE '%(%';

-- Clean up complex Add On categories
UPDATE cafe_categories 
SET name = 'Add-Ons' 
WHERE name LIKE 'Add On%' 
   OR name LIKE 'Grab N Go%'
   OR name LIKE 'Stuff on the Side%';

-- Clean up Mini Menu variations
UPDATE cafe_categories 
SET name = 'Grab & Go' 
WHERE name LIKE 'Mini Menu%' 
   OR name LIKE 'Grab and Go%'
   OR name = 'Grab N Go';

-- ===========================================
-- PHASE 3: REMOVE DUPLICATE CATEGORIES
-- ===========================================

-- Create temporary table to identify duplicates
CREATE TEMP TABLE category_keepers AS 
SELECT MIN(id) as keeper_id, name, COUNT(*) as duplicate_count
FROM cafe_categories 
GROUP BY name
HAVING COUNT(*) > 1;

-- Delete duplicates (keep the oldest record for each name)
DELETE FROM cafe_categories 
WHERE id NOT IN (
    SELECT keeper_id FROM category_keepers
) AND name IN (
    SELECT name FROM category_keepers WHERE duplicate_count > 1
);

-- Drop temp table
DROP TABLE category_keepers;

-- ===========================================
-- PHASE 4: SET PROPER DISPLAY ORDER
-- ===========================================

-- Set display order for main categories
UPDATE cafe_categories SET display_order = 1 WHERE name = 'Hot & Cold Drinks';
UPDATE cafe_categories SET display_order = 2 WHERE name = 'Smoothies';
UPDATE cafe_categories SET display_order = 3 WHERE name = 'Fresh Juices';
UPDATE cafe_categories SET display_order = 4 WHERE name = 'Wellness Shots';
UPDATE cafe_categories SET display_order = 5 WHERE name = 'Bowls';
UPDATE cafe_categories SET display_order = 6 WHERE name = 'Salads';
UPDATE cafe_categories SET display_order = 7 WHERE name = 'Wraps';
UPDATE cafe_categories SET display_order = 8 WHERE name = 'Bagels';
UPDATE cafe_categories SET display_order = 9 WHERE name = 'Combos';
UPDATE cafe_categories SET display_order = 10 WHERE name = 'Grab & Go';
UPDATE cafe_categories SET display_order = 11 WHERE name = 'Add-Ons';
UPDATE cafe_categories SET display_order = 12 WHERE name = 'Superfoods';
UPDATE cafe_categories SET display_order = 13 WHERE name = 'Cleanses';
UPDATE cafe_categories SET display_order = 14 WHERE name = 'Services';

-- Set high display order for special categories
UPDATE cafe_categories SET display_order = 20 WHERE name LIKE '%UWM%';
UPDATE cafe_categories SET display_order = 21 WHERE name = 'Merch';
UPDATE cafe_categories SET display_order = 22 WHERE name = 'Tonics';
UPDATE cafe_categories SET display_order = 23 WHERE name = 'Blendzz';
UPDATE cafe_categories SET display_order = 24 WHERE name = 'Pillow Cube';
UPDATE cafe_categories SET display_order = 25 WHERE name = 'Regular Customer Specials';

-- Set very high order for uncategorized
UPDATE cafe_categories SET display_order = 99 WHERE name = 'Uncategorized';

-- ===========================================
-- PHASE 5: VERIFICATION QUERIES
-- ===========================================

-- Show cleaned categories
SELECT name, display_order, is_active, created_at
FROM cafe_categories 
ORDER BY display_order ASC, name ASC;

-- Count categories
SELECT 
    COUNT(*) as total_categories,
    COUNT(*) FILTER (WHERE is_active = true) as active_categories,
    COUNT(*) FILTER (WHERE display_order IS NOT NULL) as categories_with_order
FROM cafe_categories;

-- Show any remaining problematic names
SELECT name, id
FROM cafe_categories 
WHERE name LIKE '%(%' 
   OR name LIKE '%,%'
   OR length(name) > 50
ORDER BY name;

-- ===========================================
-- VERIFICATION SCRIPT COMPLETE
-- ===========================================

-- After running this script:
-- 1. Test the cafe-categories API endpoint
-- 2. Verify categories display properly  
-- 3. Check that display_order column exists
-- 4. Confirm no malformed category names remain
-- 5. Proceed with Square import if all checks pass