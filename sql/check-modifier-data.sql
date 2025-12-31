-- Check if modifiers exist for the Bowl modifier groups

-- 1. Check what modifier groups are assigned to Acai Bowl
SELECT 'Acai Bowl Modifier Groups:' as info;
SELECT 
    ci.name as item_name,
    cmg.id as group_id,
    cmg.name as group_name
FROM cafe_item_modifier_groups cimg
JOIN cafe_items ci ON cimg.item_id = ci.id
JOIN cafe_modifier_groups cmg ON cimg.modifier_group_id = cmg.id
WHERE ci.name LIKE '%Acai%';

-- 2. Check what modifiers exist in those groups
SELECT 'Modifiers in Bowl Groups:' as info;
SELECT 
    cm.id,
    cm.name as modifier_name,
    cm.group_id,
    cm.group_name,
    cm.price_delta_cents,
    cmg.name as linked_group_name
FROM cafe_modifiers cm
LEFT JOIN cafe_modifier_groups cmg ON cm.group_id = cmg.id
WHERE cmg.name IN ('Add-On Bowl Topper', 'Bowl Base Add-Ins')
   OR cm.group_name IN ('Add-On Bowl Topper', 'Bowl Base Add-Ins');

-- 3. If no modifiers found, check all modifiers
SELECT 'Total modifiers in system:' as info;
SELECT COUNT(*) as total_modifiers FROM cafe_modifiers;

-- 4. Show first 10 modifiers with their groups
SELECT 'Sample modifiers:' as info;
SELECT 
    cm.name as modifier_name,
    cm.group_id,
    cm.group_name,
    cmg.name as group_from_link
FROM cafe_modifiers cm
LEFT JOIN cafe_modifier_groups cmg ON cm.group_id = cmg.id
LIMIT 10;