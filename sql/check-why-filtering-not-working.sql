-- Check why modifier filtering isn't working

-- 1. Check if cafe_item_modifier_groups has data
SELECT 'cafe_item_modifier_groups count:' as info;
SELECT COUNT(*) as total FROM cafe_item_modifier_groups;

-- 2. Check what's assigned to Acai Bowl
SELECT 'Acai Bowl assignments:' as info;
SELECT 
    ci.id as item_id,
    ci.name as item_name,
    cimg.modifier_group_id,
    cmg.name as group_name
FROM cafe_items ci
LEFT JOIN cafe_item_modifier_groups cimg ON ci.id = cimg.item_id
LEFT JOIN cafe_modifier_groups cmg ON cimg.modifier_group_id = cmg.id
WHERE ci.name LIKE '%Acai%';

-- 3. Check if the API query would return data
SELECT 'What API should return:' as info;
SELECT * FROM cafe_item_modifier_groups
WHERE is_active = true
LIMIT 10;