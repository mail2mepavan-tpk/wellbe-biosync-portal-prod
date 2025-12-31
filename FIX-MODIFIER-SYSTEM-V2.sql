-- Fix Modifier System: Load Real Square Data (V2 - Fixed Column Names)
-- Execute in Supabase SQL Editor

-- Step 1: Check current modifier structure
SELECT 'Current modifier groups in database:' as info;
SELECT DISTINCT group_name, COUNT(*) as modifier_count 
FROM cafe_modifiers 
WHERE group_name IS NOT NULL 
GROUP BY group_name 
ORDER BY modifier_count DESC;

-- Step 2: Create proper modifier groups from existing data
INSERT INTO cafe_modifier_groups (name, description, max_selections, is_required, created_at, updated_at)
SELECT DISTINCT 
    group_name as name,
    'Modifier group for ' || group_name as description,
    1 as max_selections,
    false as is_required,
    NOW() as created_at,
    NOW() as updated_at
FROM cafe_modifiers 
WHERE group_name IS NOT NULL 
AND group_name NOT IN (SELECT name FROM cafe_modifier_groups)
ON CONFLICT (name) DO NOTHING;

-- Step 3: Update modifiers to link to proper groups
UPDATE cafe_modifiers 
SET modifier_group_id = (
    SELECT id FROM cafe_modifier_groups 
    WHERE cafe_modifier_groups.name = cafe_modifiers.group_name
)
WHERE group_name IS NOT NULL 
AND modifier_group_id IS NULL;

-- Step 4: Show what we've created
SELECT 'Modifier groups created:' as info;
SELECT name, description, max_selections, is_required 
FROM cafe_modifier_groups 
ORDER BY name;

SELECT 'Sample modifiers per group:' as info;
SELECT mg.name as group_name, m.name as modifier_name, m.price_delta_cents
FROM cafe_modifier_groups mg
JOIN cafe_modifiers m ON m.modifier_group_id = mg.id
ORDER BY mg.name, m.name
LIMIT 20;

-- Step 5: Check what columns exist in cafe_items
SELECT 'Checking cafe_items table structure:' as info;
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'cafe_items' 
AND column_name LIKE '%price%'
ORDER BY column_name;

-- Step 6: Show items that look like modifiers (using correct column name)
SELECT 'Items that look like modifiers:' as info;
SELECT name, 
       CASE 
           WHEN price_cents IS NOT NULL THEN price_cents::text || ' cents'
           WHEN base_price_cents IS NOT NULL THEN base_price_cents::text || ' cents'
           ELSE 'No price found'
       END as price_info
FROM cafe_items 
WHERE name LIKE '%Add%' OR name LIKE '%add%' OR name LIKE '%- Add%'
ORDER BY name
LIMIT 10;

SELECT 'Modifier system migration completed!' as result;