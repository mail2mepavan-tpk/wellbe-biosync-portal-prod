-- Fix modifier group linking issue
-- The API expects modifiers to have either group_name or group_id that matches

-- First check what's in cafe_modifiers
SELECT 'Checking cafe_modifiers structure:' as info;
SELECT 
    cm.id,
    cm.name as modifier_name,
    cm.group_name,
    cm.group_id,
    cm.price_delta_cents,
    cmg.name as linked_group_name
FROM cafe_modifiers cm
LEFT JOIN cafe_modifier_groups cmg ON cm.group_id = cmg.id
LIMIT 10;

-- Check what modifier groups we have
SELECT 'Cafe modifier groups:' as info;
SELECT id, name FROM cafe_modifier_groups WHERE is_active = true;

-- Update cafe_modifiers to ensure group_name matches the linked group
UPDATE cafe_modifiers cm
SET group_name = cmg.name
FROM cafe_modifier_groups cmg
WHERE cm.group_id = cmg.id
  AND (cm.group_name IS NULL OR cm.group_name != cmg.name);

-- If modifiers don't have group_id, try to link them by group_name
UPDATE cafe_modifiers cm
SET group_id = cmg.id
FROM cafe_modifier_groups cmg
WHERE cm.group_name = cmg.name
  AND cm.group_id IS NULL;

-- Create some modifiers for the Bowl modifier groups if they don't exist
DO $$
DECLARE
    bowl_topper_id UUID;
    bowl_addins_id UUID;
BEGIN
    -- Get the Bowl modifier group IDs
    SELECT id INTO bowl_topper_id FROM cafe_modifier_groups WHERE name = 'Add-On Bowl Topper';
    SELECT id INTO bowl_addins_id FROM cafe_modifier_groups WHERE name = 'Bowl Base Add-Ins';
    
    -- Create modifiers if the groups exist but have no modifiers
    IF bowl_topper_id IS NOT NULL THEN
        -- Check if modifiers exist for this group
        IF NOT EXISTS (SELECT 1 FROM cafe_modifiers WHERE group_id = bowl_topper_id) THEN
            INSERT INTO cafe_modifiers (group_id, group_name, name, price_delta_cents) VALUES
                (bowl_topper_id, 'Add-On Bowl Topper', 'Extra Granola', 150),
                (bowl_topper_id, 'Add-On Bowl Topper', 'Extra Honey', 100),
                (bowl_topper_id, 'Add-On Bowl Topper', 'Chia Seeds', 150),
                (bowl_topper_id, 'Add-On Bowl Topper', 'Hemp Hearts', 200),
                (bowl_topper_id, 'Add-On Bowl Topper', 'Cacao Nibs', 150);
        END IF;
    END IF;
    
    IF bowl_addins_id IS NOT NULL THEN
        -- Check if modifiers exist for this group
        IF NOT EXISTS (SELECT 1 FROM cafe_modifiers WHERE group_id = bowl_addins_id) THEN
            INSERT INTO cafe_modifiers (group_id, group_name, name, price_delta_cents) VALUES
                (bowl_addins_id, 'Bowl Base Add-Ins', 'Protein Powder', 300),
                (bowl_addins_id, 'Bowl Base Add-Ins', 'Peanut Butter', 200),
                (bowl_addins_id, 'Bowl Base Add-Ins', 'Almond Butter', 250),
                (bowl_addins_id, 'Bowl Base Add-Ins', 'Extra Acai', 300);
        END IF;
    END IF;
END $$;

-- Verify the fix
SELECT 'Modifiers after fix:' as info;
SELECT 
    cm.name as modifier_name,
    cm.group_name,
    cmg.name as group_name_from_link,
    cm.price_delta_cents
FROM cafe_modifiers cm
JOIN cafe_modifier_groups cmg ON cm.group_id = cmg.id
WHERE cmg.name IN ('Add-On Bowl Topper', 'Bowl Base Add-Ins')
ORDER BY cmg.name, cm.name;