-- Hide all add-on categories from kiosk display
-- Execute in Supabase SQL Editor

-- Step 1: Hide all categories that contain "Add" or "add" 
UPDATE cafe_categories 
SET kiosk_visible = false 
WHERE LOWER(name) LIKE '%add%';

-- Step 2: Hide other non-menu categories
UPDATE cafe_categories 
SET kiosk_visible = false 
WHERE name IN ('Uncategorized', 'Services', 'Merch', 'Pillow Cube');

-- Step 3: Show main menu categories
UPDATE cafe_categories 
SET kiosk_visible = true 
WHERE name IN ('Smoothies', 'Salads', 'Bowls', 'Wraps', 'Bagels', 'Hot & Cold Drinks', 'Juices (Fresh)', 'Shots', 'Blendzz', 'Burgers & Tots', 'Combos', 'Cleanses', 'Superfoods', 'Tonics');

-- Step 4: Show results
SELECT name, kiosk_visible 
FROM cafe_categories 
ORDER BY kiosk_visible DESC, name;

SELECT 'Add-on categories hidden from kiosk!' as result;