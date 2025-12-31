-- Update Café Modifiers Schema for Complex Variations
-- Version 1.1.0
-- Date: 2025-01-18
-- Purpose: Add support for complex modifier groups with required/optional variations

-- 1. Create Modifier Groups Table
CREATE TABLE IF NOT EXISTS cafe_modifier_groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    min_select INTEGER DEFAULT 0 CHECK (min_select >= 0),
    max_select INTEGER DEFAULT 1 CHECK (max_select >= 1),
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT valid_selection_range CHECK (min_select <= max_select)
);

-- 2. Update Modifiers Table to reference groups
-- First, add the group_id column if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'cafe_modifiers' AND column_name = 'group_id') THEN
        ALTER TABLE cafe_modifiers ADD COLUMN group_id UUID REFERENCES cafe_modifier_groups(id) ON DELETE CASCADE;
    END IF;
END $$;

-- Add other missing columns
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'cafe_modifiers' AND column_name = 'description') THEN
        ALTER TABLE cafe_modifiers ADD COLUMN description TEXT;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'cafe_modifiers' AND column_name = 'sort_order') THEN
        ALTER TABLE cafe_modifiers ADD COLUMN sort_order INTEGER DEFAULT 0;
    END IF;
END $$;

-- 3. Remove old group_name column if it exists and migrate data
DO $$ 
BEGIN
    -- Migrate existing group_name data to new groups table
    IF EXISTS (SELECT 1 FROM information_schema.columns 
               WHERE table_name = 'cafe_modifiers' AND column_name = 'group_name') THEN
        
        -- Create groups from existing group_name values
        INSERT INTO cafe_modifier_groups (name, min_select, max_select)
        SELECT DISTINCT 
            COALESCE(group_name, 'Default Options') as name,
            0 as min_select,
            1 as max_select
        FROM cafe_modifiers 
        WHERE group_name IS NOT NULL
        ON CONFLICT DO NOTHING;
        
        -- Update modifiers to reference the new groups
        UPDATE cafe_modifiers 
        SET group_id = (
            SELECT id FROM cafe_modifier_groups 
            WHERE name = COALESCE(cafe_modifiers.group_name, 'Default Options')
            LIMIT 1
        )
        WHERE group_id IS NULL;
        
        -- Drop the old column
        ALTER TABLE cafe_modifiers DROP COLUMN IF EXISTS group_name;
    END IF;
END $$;

-- 4. Update Item-Modifier Mapping to use groups
-- Remove old cafe_item_modifiers table and recreate with group reference
DROP TABLE IF EXISTS cafe_item_modifiers CASCADE;

CREATE TABLE cafe_item_modifier_groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_id UUID NOT NULL REFERENCES cafe_items(id) ON DELETE CASCADE,
    group_id UUID NOT NULL REFERENCES cafe_modifier_groups(id) ON DELETE CASCADE,
    is_required BOOLEAN DEFAULT false,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(item_id, group_id)
);

-- 5. Insert some default modifier groups
INSERT INTO cafe_modifier_groups (name, description, min_select, max_select, sort_order) VALUES
    ('Size', 'Choose your size', 1, 1, 1),
    ('Milk Type', 'Choose your milk preference', 0, 1, 2),
    ('Sweetener', 'Add sweetener', 0, 1, 3),
    ('Extra Shots', 'Add extra espresso shots', 0, 3, 4),
    ('Toppings', 'Choose your toppings', 0, 5, 5),
    ('Temperature', 'Hot or cold preparation', 1, 1, 6)
ON CONFLICT DO NOTHING;

-- 6. Insert some default modifiers for each group
DO $$
DECLARE
    size_group_id UUID;
    milk_group_id UUID;
    sweetener_group_id UUID;
    shots_group_id UUID;
    toppings_group_id UUID;
    temp_group_id UUID;
BEGIN
    -- Get group IDs
    SELECT id INTO size_group_id FROM cafe_modifier_groups WHERE name = 'Size';
    SELECT id INTO milk_group_id FROM cafe_modifier_groups WHERE name = 'Milk Type';
    SELECT id INTO sweetener_group_id FROM cafe_modifier_groups WHERE name = 'Sweetener';
    SELECT id INTO shots_group_id FROM cafe_modifier_groups WHERE name = 'Extra Shots';
    SELECT id INTO toppings_group_id FROM cafe_modifier_groups WHERE name = 'Toppings';
    SELECT id INTO temp_group_id FROM cafe_modifier_groups WHERE name = 'Temperature';

    -- Size modifiers
    INSERT INTO cafe_modifiers (group_id, name, price_delta_cents, sort_order) VALUES
        (size_group_id, 'Small', -50, 1),
        (size_group_id, 'Medium', 0, 2),
        (size_group_id, 'Large', 50, 3),
        (size_group_id, 'Extra Large', 100, 4);

    -- Milk type modifiers
    INSERT INTO cafe_modifiers (group_id, name, price_delta_cents, sort_order) VALUES
        (milk_group_id, 'Whole Milk', 0, 1),
        (milk_group_id, 'Oat Milk', 75, 2),
        (milk_group_id, 'Almond Milk', 75, 3),
        (milk_group_id, 'Coconut Milk', 75, 4),
        (milk_group_id, 'Soy Milk', 50, 5);

    -- Sweetener modifiers
    INSERT INTO cafe_modifiers (group_id, name, price_delta_cents, sort_order) VALUES
        (sweetener_group_id, 'Sugar', 0, 1),
        (sweetener_group_id, 'Honey', 25, 2),
        (sweetener_group_id, 'Stevia', 0, 3),
        (sweetener_group_id, 'Agave', 25, 4);

    -- Extra shots modifiers
    INSERT INTO cafe_modifiers (group_id, name, price_delta_cents, sort_order) VALUES
        (shots_group_id, '1 Extra Shot', 75, 1),
        (shots_group_id, '2 Extra Shots', 150, 2),
        (shots_group_id, '3 Extra Shots', 225, 3);

    -- Toppings modifiers
    INSERT INTO cafe_modifiers (group_id, name, price_delta_cents, sort_order) VALUES
        (toppings_group_id, 'Whipped Cream', 50, 1),
        (toppings_group_id, 'Cinnamon', 0, 2),
        (toppings_group_id, 'Chocolate Drizzle', 50, 3),
        (toppings_group_id, 'Caramel Drizzle', 50, 4),
        (toppings_group_id, 'Vanilla Powder', 25, 5);

    -- Temperature modifiers
    INSERT INTO cafe_modifiers (group_id, name, price_delta_cents, sort_order) VALUES
        (temp_group_id, 'Hot', 0, 1),
        (temp_group_id, 'Iced', 0, 2),
        (temp_group_id, 'Extra Hot', 0, 3),
        (temp_group_id, 'Room Temperature', 0, 4);

END $$;

-- 7. Update Order Item Modifiers to store group information
-- Add group_id to order item modifiers for better tracking
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name = 'cafe_order_item_mods' AND column_name = 'group_id') THEN
        ALTER TABLE cafe_order_item_mods ADD COLUMN group_id UUID;
    END IF;
END $$;

-- 8. Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_cafe_modifier_groups_sort ON cafe_modifier_groups(sort_order);
CREATE INDEX IF NOT EXISTS idx_cafe_modifiers_group ON cafe_modifiers(group_id);
CREATE INDEX IF NOT EXISTS idx_cafe_modifiers_sort ON cafe_modifiers(group_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_cafe_item_modifier_groups_item ON cafe_item_modifier_groups(item_id);
CREATE INDEX IF NOT EXISTS idx_cafe_item_modifier_groups_group ON cafe_item_modifier_groups(group_id);

-- 9. Add update triggers
CREATE TRIGGER update_cafe_modifier_groups_updated_at BEFORE UPDATE ON cafe_modifier_groups
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 10. Grant permissions
GRANT ALL ON cafe_modifier_groups TO postgres;
GRANT ALL ON cafe_item_modifier_groups TO postgres;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres;

-- 11. Add some example item-modifier group associations
-- This associates the first café item with some modifier groups
DO $$
DECLARE
    first_item_id UUID;
    size_group_id UUID;
    milk_group_id UUID;
    temp_group_id UUID;
BEGIN
    -- Get first item
    SELECT id INTO first_item_id FROM cafe_items LIMIT 1;
    
    -- Get group IDs
    SELECT id INTO size_group_id FROM cafe_modifier_groups WHERE name = 'Size';
    SELECT id INTO milk_group_id FROM cafe_modifier_groups WHERE name = 'Milk Type';
    SELECT id INTO temp_group_id FROM cafe_modifier_groups WHERE name = 'Temperature';

    -- Associate item with modifier groups (if item exists)
    IF first_item_id IS NOT NULL THEN
        INSERT INTO cafe_item_modifier_groups (item_id, group_id, is_required, sort_order) VALUES
            (first_item_id, size_group_id, true, 1),  -- Size is required
            (first_item_id, temp_group_id, true, 2),  -- Temperature is required
            (first_item_id, milk_group_id, false, 3)  -- Milk type is optional
        ON CONFLICT DO NOTHING;
    END IF;
END $$;

-- 12. Create helpful views
CREATE OR REPLACE VIEW cafe_modifier_groups_with_counts AS
SELECT 
    g.*,
    COUNT(m.id) as modifier_count,
    COUNT(img.item_id) as item_count
FROM cafe_modifier_groups g
LEFT JOIN cafe_modifiers m ON g.id = m.group_id AND m.is_active = true
LEFT JOIN cafe_item_modifier_groups img ON g.id = img.group_id
WHERE g.is_active = true
GROUP BY g.id, g.name, g.description, g.min_select, g.max_select, g.sort_order, g.is_active, g.created_at, g.updated_at
ORDER BY g.sort_order;

-- Verification queries
SELECT 'Modifier Groups Created' as status, COUNT(*) as count FROM cafe_modifier_groups;
SELECT 'Modifiers Created' as status, COUNT(*) as count FROM cafe_modifiers WHERE group_id IS NOT NULL;
SELECT 'Item-Group Associations' as status, COUNT(*) as count FROM cafe_item_modifier_groups;