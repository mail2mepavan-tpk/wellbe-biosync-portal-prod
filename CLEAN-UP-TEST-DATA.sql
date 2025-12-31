-- CLEAN UP HARDCODED TEST DATA
-- Remove all the fake variations that were added for testing

-- Step 1: Remove fake Size variations (Small, Medium, Large)
DELETE FROM item_add_ons 
WHERE category = 'variation' 
AND name IN ('Small', 'Medium', 'Large')
AND item_id IN (
    SELECT id FROM cafe_items 
    WHERE name ILIKE '%Hot & Cold Drinks (Test)%'
);

-- Step 2: Remove any other test add-ons that might exist
DELETE FROM item_add_ons 
WHERE item_id IN (
    SELECT id FROM cafe_items 
    WHERE name ILIKE '%Test%'
) 
AND name ILIKE '%test%';

-- Step 3: Verify cleanup
SELECT 
    'Cleanup completed - showing remaining add-ons for test items:' as status;

SELECT 
    i.name as item_name,
    a.name as addon_name,
    a.category,
    a.price_cents
FROM cafe_items i
LEFT JOIN item_add_ons a ON i.id = a.item_id
WHERE i.name ILIKE '%Test%'
ORDER BY i.name, a.category, a.name;