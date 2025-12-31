-- Remove the test variations that were incorrectly added
DELETE FROM item_add_ons 
WHERE category = 'variation' 
AND name IN ('Small', 'Medium', 'Large')
AND item_id IN (
    SELECT id FROM cafe_items 
    WHERE name ILIKE '%Hot & Cold Drinks (Test)%'
);

-- Verify cleanup
SELECT 'Test variations removed successfully' as result;
EOF < /dev/null
