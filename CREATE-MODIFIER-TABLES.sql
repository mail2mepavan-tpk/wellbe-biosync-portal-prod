-- Create Missing Modifier System Tables
-- Execute in Supabase SQL Editor

-- Step 1: Create cafe_modifier_groups table
CREATE TABLE IF NOT EXISTS cafe_modifier_groups (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(255) NOT NULL UNIQUE,
    description TEXT,
    max_selections INTEGER DEFAULT 1,
    is_required BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 2: Add modifier_group_id to cafe_modifiers if it doesn't exist
ALTER TABLE cafe_modifiers 
ADD COLUMN IF NOT EXISTS modifier_group_id UUID REFERENCES cafe_modifier_groups(id);

-- Step 3: Create cafe_item_modifier_groups table (for linking items to modifier groups)
CREATE TABLE IF NOT EXISTS cafe_item_modifier_groups (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    item_id UUID NOT NULL REFERENCES cafe_items(id) ON DELETE CASCADE,
    modifier_group_id UUID NOT NULL REFERENCES cafe_modifier_groups(id) ON DELETE CASCADE,
    is_required BOOLEAN DEFAULT false,
    max_selections INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(item_id, modifier_group_id)
);

-- Step 4: Check what modifier data we have
SELECT 'Current modifier structure:' as info;
SELECT COUNT(*) as total_modifiers FROM cafe_modifiers;
SELECT COUNT(DISTINCT group_name) as unique_groups FROM cafe_modifiers WHERE group_name IS NOT NULL;
SELECT group_name, COUNT(*) as modifier_count 
FROM cafe_modifiers 
WHERE group_name IS NOT NULL 
GROUP BY group_name 
ORDER BY modifier_count DESC
LIMIT 10;

-- Step 5: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_cafe_modifiers_group_id ON cafe_modifiers(modifier_group_id);
CREATE INDEX IF NOT EXISTS idx_cafe_item_modifier_groups_item_id ON cafe_item_modifier_groups(item_id);
CREATE INDEX IF NOT EXISTS idx_cafe_item_modifier_groups_group_id ON cafe_item_modifier_groups(modifier_group_id);

SELECT 'Modifier system tables created successfully!' as result;