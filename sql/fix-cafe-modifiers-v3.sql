-- Fix Café Modifiers System V3 - Add all missing columns first
-- Date: 2025-10-31
-- Purpose: Fix table structure completely before migrating data

-- Step 1: Add ALL missing columns to cafe_modifier_groups first
DO $$
BEGIN
    -- Add min_selections if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'cafe_modifier_groups' 
                   AND column_name = 'min_selections') THEN
        ALTER TABLE cafe_modifier_groups ADD COLUMN min_selections INTEGER DEFAULT 0;
    END IF;
    
    -- Add sort_order if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'cafe_modifier_groups' 
                   AND column_name = 'sort_order') THEN
        ALTER TABLE cafe_modifier_groups ADD COLUMN sort_order INTEGER DEFAULT 0;
    END IF;
    
    -- Add display_name if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'cafe_modifier_groups' 
                   AND column_name = 'display_name') THEN
        ALTER TABLE cafe_modifier_groups ADD COLUMN display_name TEXT;
    END IF;
    
    -- Add created_at if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'cafe_modifier_groups' 
                   AND column_name = 'created_at') THEN
        ALTER TABLE cafe_modifier_groups ADD COLUMN created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP;
    END IF;
    
    -- Add updated_at if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'cafe_modifier_groups' 
                   AND column_name = 'updated_at') THEN
        ALTER TABLE cafe_modifier_groups ADD COLUMN updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP;
    END IF;
    
    RAISE NOTICE 'Added missing columns to cafe_modifier_groups';
END $$;

-- Step 2: Now migrate data from modifier_groups if it exists
DO $$
BEGIN
    -- If modifier_groups table exists, copy its data
    IF EXISTS (SELECT 1 FROM information_schema.tables 
               WHERE table_name = 'modifier_groups') THEN
        
        -- Insert data with all columns now available
        INSERT INTO cafe_modifier_groups (
            id, 
            name, 
            description, 
            is_required,
            max_selections,
            min_selections,
            sort_order,
            is_active
        )
        SELECT 
            id,
            name,
            description,
            CASE 
                WHEN COALESCE(min_selections, 0) > 0 THEN true 
                ELSE false 
            END as is_required,
            COALESCE(max_selections, 1),
            COALESCE(min_selections, 0),
            COALESCE(sort_order, 0),
            COALESCE(is_active, true)
        FROM modifier_groups
        WHERE NOT EXISTS (
            SELECT 1 FROM cafe_modifier_groups 
            WHERE cafe_modifier_groups.id = modifier_groups.id
        );
        
        RAISE NOTICE 'Migrated % modifier groups from existing table', 
            (SELECT COUNT(*) FROM modifier_groups WHERE NOT EXISTS (
                SELECT 1 FROM cafe_modifier_groups 
                WHERE cafe_modifier_groups.id = modifier_groups.id
            ));
    END IF;
    
    -- If we have modifiers with group_name but no groups, create groups from them
    IF EXISTS (SELECT 1 FROM cafe_modifiers WHERE group_name IS NOT NULL) THEN
        INSERT INTO cafe_modifier_groups (name, description)
        SELECT DISTINCT 
            group_name as name,
            'Auto-created from existing modifiers' as description
        FROM cafe_modifiers 
        WHERE group_name IS NOT NULL
            AND group_name NOT IN (SELECT name FROM cafe_modifier_groups);
        
        RAISE NOTICE 'Created groups from modifier group_names';
    END IF;
END $$;

-- Step 3: Create cafe_item_modifier_groups table if it doesn't exist
CREATE TABLE IF NOT EXISTS cafe_item_modifier_groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_id UUID NOT NULL REFERENCES cafe_items(id) ON DELETE CASCADE,
    modifier_group_id UUID NOT NULL REFERENCES cafe_modifier_groups(id) ON DELETE CASCADE,
    is_active BOOLEAN DEFAULT true,
    is_required BOOLEAN DEFAULT false,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(item_id, modifier_group_id)
);

-- Step 4: Migrate from item_modifier_groups if it exists
DO $$
DECLARE
    migrated_count INTEGER := 0;
BEGIN
    -- Check if item_modifier_groups exists (without cafe_ prefix)
    IF EXISTS (SELECT 1 FROM information_schema.tables 
               WHERE table_name = 'item_modifier_groups') THEN
        
        -- First ensure all referenced modifier groups exist in cafe_modifier_groups
        INSERT INTO cafe_modifier_groups (id, name, is_required, sort_order)
        SELECT DISTINCT
            mg.id,
            mg.name,
            CASE 
                WHEN COALESCE(mg.min_selections, 0) > 0 THEN true 
                ELSE false 
            END as is_required,
            COALESCE(mg.sort_order, 0)
        FROM item_modifier_groups img
        JOIN modifier_groups mg ON img.modifier_group_id = mg.id
        WHERE NOT EXISTS (
            SELECT 1 FROM cafe_modifier_groups 
            WHERE cafe_modifier_groups.id = mg.id
        );
        
        -- Now migrate the assignments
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
        WHERE NOT EXISTS (
            SELECT 1 FROM cafe_item_modifier_groups
            WHERE cafe_item_modifier_groups.item_id = item_modifier_groups.item_id
            AND cafe_item_modifier_groups.modifier_group_id = item_modifier_groups.modifier_group_id
        );
        
        GET DIAGNOSTICS migrated_count = ROW_COUNT;
        RAISE NOTICE 'Migrated % item-modifier group assignments', migrated_count;
    END IF;
END $$;

-- Step 5: Update cafe_modifiers to link to cafe_modifier_groups
DO $$
BEGIN
    -- Add group_id column if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'cafe_modifiers' 
                   AND column_name = 'group_id') THEN
        ALTER TABLE cafe_modifiers 
        ADD COLUMN group_id UUID REFERENCES cafe_modifier_groups(id);
    END IF;
    
    -- Link modifiers to their groups based on group_name
    UPDATE cafe_modifiers cm
    SET group_id = cmg.id
    FROM cafe_modifier_groups cmg
    WHERE cm.group_name = cmg.name
        AND cm.group_id IS NULL;
        
    RAISE NOTICE 'Linked modifiers to cafe_modifier_groups';
END $$;

-- Step 6: Add any missing columns to cafe_modifiers
DO $$
BEGIN
    -- Ensure group_name column exists (for backward compatibility)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'cafe_modifiers' 
                   AND column_name = 'group_name') THEN
        ALTER TABLE cafe_modifiers ADD COLUMN group_name TEXT;
        
        -- Populate group_name from linked groups
        UPDATE cafe_modifiers cm
        SET group_name = cmg.name
        FROM cafe_modifier_groups cmg
        WHERE cm.group_id = cmg.id
            AND cm.group_name IS NULL;
    END IF;
END $$;

-- Step 7: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_cafe_item_modifier_groups_item 
    ON cafe_item_modifier_groups(item_id);
CREATE INDEX IF NOT EXISTS idx_cafe_item_modifier_groups_group 
    ON cafe_item_modifier_groups(modifier_group_id);
CREATE INDEX IF NOT EXISTS idx_cafe_item_modifier_groups_active 
    ON cafe_item_modifier_groups(is_active);
CREATE INDEX IF NOT EXISTS idx_cafe_modifier_groups_active 
    ON cafe_modifier_groups(is_active);
CREATE INDEX IF NOT EXISTS idx_cafe_modifiers_group 
    ON cafe_modifiers(group_id);

-- Step 8: Add update triggers
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Add triggers if they don't exist
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger 
                   WHERE tgname = 'update_cafe_modifier_groups_updated_at') THEN
        CREATE TRIGGER update_cafe_modifier_groups_updated_at 
        BEFORE UPDATE ON cafe_modifier_groups
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_trigger 
                   WHERE tgname = 'update_cafe_item_modifier_groups_updated_at') THEN
        CREATE TRIGGER update_cafe_item_modifier_groups_updated_at 
        BEFORE UPDATE ON cafe_item_modifier_groups
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END $$;

-- Step 9: Grant permissions
GRANT ALL ON cafe_modifier_groups TO postgres, anon, authenticated;
GRANT ALL ON cafe_item_modifier_groups TO postgres, anon, authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, anon, authenticated;

-- Step 10: Summary report
DO $$
DECLARE
    cafe_modifiers_count INTEGER;
    cafe_groups_count INTEGER;
    cafe_assignments_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO cafe_modifiers_count FROM cafe_modifiers;
    SELECT COUNT(*) INTO cafe_groups_count FROM cafe_modifier_groups;
    SELECT COUNT(*) INTO cafe_assignments_count FROM cafe_item_modifier_groups;
    
    RAISE NOTICE '========================================';
    RAISE NOTICE 'CAFÉ MODIFIER SYSTEM FIX COMPLETE!';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'cafe_modifiers: % records preserved', cafe_modifiers_count;
    RAISE NOTICE 'cafe_modifier_groups: % groups ready', cafe_groups_count;
    RAISE NOTICE 'cafe_item_modifier_groups: % assignments', cafe_assignments_count;
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Your modifier data has been preserved!';
    RAISE NOTICE 'The kiosk should now show modifiers correctly.';
END $$;