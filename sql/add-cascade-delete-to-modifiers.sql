-- Add cascade delete to cafe_modifiers foreign key
-- This allows deleting a modifier group to automatically delete its modifiers

-- First, drop the existing foreign key constraint if it exists
ALTER TABLE cafe_modifiers 
DROP CONSTRAINT IF EXISTS cafe_modifiers_group_name_fkey;

-- Add the foreign key back with CASCADE DELETE
ALTER TABLE cafe_modifiers
ADD CONSTRAINT cafe_modifiers_group_name_fkey 
FOREIGN KEY (group_name) 
REFERENCES cafe_modifier_groups(name) 
ON DELETE CASCADE;

-- This is 100% safe because:
-- 1. It only affects the deletion behavior
-- 2. It doesn't delete or modify any existing data
-- 3. It maintains referential integrity
-- 4. When you delete a modifier group, its modifiers are deleted too (which is what you want)