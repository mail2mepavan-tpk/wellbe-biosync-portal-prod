-- Add kiosk visibility control to categories
-- Execute in Supabase SQL Editor

-- Step 1: Add kiosk_visible column to cafe_categories
ALTER TABLE cafe_categories ADD COLUMN IF NOT EXISTS kiosk_visible BOOLEAN DEFAULT true;

-- Step 2: Set main categories as visible, hide others
UPDATE cafe_categories SET kiosk_visible = true 
WHERE name IN ('Smoothies', 'Salads', 'Bowls', 'Wraps', 'Hot & Cold Drinks', 'Juices (Fresh)', 'Shots', 'Bagels');

-- Step 3: Hide add-on categories from main kiosk display
UPDATE cafe_categories SET kiosk_visible = false 
WHERE name LIKE '%Add%' OR name LIKE '%add%' OR name = 'Uncategorized';

-- Step 4: Show results
SELECT name, kiosk_visible, display_order 
FROM cafe_categories 
ORDER BY display_order;

SELECT 'Kiosk visibility control added successfully!' as result;