-- Debug why modifiers aren't showing

-- 1. Check cafe_modifiers structure
SELECT 'cafe_modifiers columns:' as info;
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'cafe_modifiers'
ORDER BY ordinal_position;

-- 2. Check if cafe_modifiers has group_id column
SELECT 'Does cafe_modifiers have group_id?' as info;
SELECT 
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'cafe_modifiers' 
            AND column_name = 'group_id'
        ) THEN 'YES - group_id column exists'
        ELSE 'NO - group_id column missing'
    END as has_group_id;

-- 3. If group_id doesn't exist, we need to link by group_name
SELECT 'Modifiers and their groups:' as info;
SELECT 
    cm.id,
    cm.name as modifier_name,
    cm.group_name,
    cmg.id as group_id,
    cmg.name as group_name_from_groups_table
FROM cafe_modifiers cm
LEFT JOIN cafe_modifier_groups cmg ON cm.group_name = cmg.name
WHERE cm.group_name IN (
    SELECT name FROM cafe_modifier_groups 
    WHERE id IN (
        SELECT modifier_group_id 
        FROM cafe_item_modifier_groups 
        WHERE item_id IN (
            SELECT id FROM cafe_items WHERE name LIKE '%Acai%'
        )
    )
)
LIMIT 20;