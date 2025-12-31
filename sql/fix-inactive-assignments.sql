-- Check and fix inactive assignments

-- 1. See what's in cafe_item_modifier_groups
SELECT 'Current assignments:' as info;
SELECT 
    cimg.*,
    ci.name as item_name,
    cmg.name as group_name
FROM cafe_item_modifier_groups cimg
JOIN cafe_items ci ON cimg.item_id = ci.id
LEFT JOIN cafe_modifier_groups cmg ON cimg.modifier_group_id = cmg.id
WHERE ci.name LIKE '%Acai%';

-- 2. Update all assignments to be active
UPDATE cafe_item_modifier_groups 
SET is_active = true
WHERE item_id IN (
    SELECT id FROM cafe_items WHERE name LIKE '%Acai%'
);

-- 3. Verify the update
SELECT 'After update:' as info;
SELECT 
    cimg.*,
    ci.name as item_name,
    cmg.name as group_name
FROM cafe_item_modifier_groups cimg
JOIN cafe_items ci ON cimg.item_id = ci.id
LEFT JOIN cafe_modifier_groups cmg ON cimg.modifier_group_id = cmg.id
WHERE ci.name LIKE '%Acai%'
AND cimg.is_active = true;