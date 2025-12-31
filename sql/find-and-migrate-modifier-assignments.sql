-- Find and migrate existing modifier assignments
-- This will locate your modifier assignments and copy them to cafe_item_modifier_groups

-- First, let's see what we have
DO $$
DECLARE
    assignments_count INTEGER;
    old_assignments_count INTEGER;
BEGIN
    -- Check current cafe_item_modifier_groups
    SELECT COUNT(*) INTO assignments_count FROM cafe_item_modifier_groups;
    RAISE NOTICE 'Current cafe_item_modifier_groups count: %', assignments_count;
    
    -- Check if assignments exist in item_modifier_groups (old table)
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'item_modifier_groups') THEN
        SELECT COUNT(*) INTO old_assignments_count FROM item_modifier_groups;
        RAISE NOTICE 'Found item_modifier_groups table with % assignments', old_assignments_count;
        
        -- Migrate if we have data there
        IF old_assignments_count > 0 AND assignments_count = 0 THEN
            RAISE NOTICE 'Migrating assignments from item_modifier_groups to cafe_item_modifier_groups...';
            
            INSERT INTO cafe_item_modifier_groups (
                item_id,
                modifier_group_id,
                is_active,
                is_required,
                sort_order
            )
            SELECT 
                item_id,
                modifier_group_id,
                COALESCE(is_active, true),
                COALESCE(is_required, false),
                COALESCE(sort_order, 0)
            FROM item_modifier_groups
            WHERE item_id IN (SELECT id FROM cafe_items)
                AND modifier_group_id IN (SELECT id FROM cafe_modifier_groups);
                
            GET DIAGNOSTICS assignments_count = ROW_COUNT;
            RAISE NOTICE 'Successfully migrated % assignments!', assignments_count;
        END IF;
    END IF;
    
    -- Check other possible tables where assignments might be
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'cafe_item_modifiers') THEN
        RAISE NOTICE 'Found cafe_item_modifiers table - checking for data...';
        
        -- This might be a different structure - let's check
        SELECT COUNT(*) INTO old_assignments_count FROM cafe_item_modifiers;
        RAISE NOTICE 'cafe_item_modifiers has % records', old_assignments_count;
    END IF;
    
    -- Final check
    SELECT COUNT(*) INTO assignments_count FROM cafe_item_modifier_groups;
    RAISE NOTICE '========================================';
    RAISE NOTICE 'FINAL STATUS: cafe_item_modifier_groups now has % assignments', assignments_count;
    
    -- Show sample of what we have
    IF assignments_count > 0 THEN
        RAISE NOTICE 'Sample assignments migrated successfully!';
    ELSE
        RAISE NOTICE 'WARNING: No assignments found to migrate.';
        RAISE NOTICE 'You may need to reassign modifiers using the Unified Item Manager.';
    END IF;
END $$;

-- Let's also check what Acai Bowl items exist and their IDs
SELECT 'Acai Bowl Items:' as info;
SELECT id, name, sku FROM cafe_items 
WHERE LOWER(name) LIKE '%acai%' OR LOWER(sku) LIKE '%acai%';

-- Check what modifier groups exist
SELECT 'Active Modifier Groups:' as info;
SELECT id, name, description FROM cafe_modifier_groups 
WHERE is_active = true
ORDER BY sort_order, name;

-- Show current assignments for Acai items
SELECT 'Current Acai Bowl Assignments:' as info;
SELECT 
    ci.name as item_name,
    cmg.name as modifier_group_name,
    cimg.is_required,
    cimg.is_active
FROM cafe_item_modifier_groups cimg
JOIN cafe_items ci ON cimg.item_id = ci.id
JOIN cafe_modifier_groups cmg ON cimg.modifier_group_id = cmg.id
WHERE LOWER(ci.name) LIKE '%acai%'
ORDER BY ci.name, cimg.sort_order;