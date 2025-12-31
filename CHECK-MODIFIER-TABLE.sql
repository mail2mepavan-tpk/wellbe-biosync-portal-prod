-- Check cafe_modifiers table structure and fix any issues
-- Execute in Supabase SQL Editor

-- Step 1: Check table structure
SELECT 'Checking cafe_modifiers table structure:' as info;
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns 
WHERE table_name = 'cafe_modifiers'
ORDER BY ordinal_position;

-- Step 2: Check if we need to add missing columns
ALTER TABLE cafe_modifiers ADD COLUMN IF NOT EXISTS id UUID DEFAULT gen_random_uuid() PRIMARY KEY;
ALTER TABLE cafe_modifiers ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
ALTER TABLE cafe_modifiers ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Step 3: Ensure is_active column exists and has default
ALTER TABLE cafe_modifiers ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

-- Step 4: Show sample of existing data
SELECT 'Sample existing modifiers:' as info;
SELECT name, group_name, price_delta_cents, is_active
FROM cafe_modifiers 
ORDER BY group_name, name
LIMIT 10;

-- Step 5: Check for any NULL values that might cause issues
SELECT 'Checking for data issues:' as info;
SELECT 
    COUNT(*) as total_modifiers,
    COUNT(CASE WHEN name IS NULL THEN 1 END) as null_names,
    COUNT(CASE WHEN is_active IS NULL THEN 1 END) as null_is_active
FROM cafe_modifiers;

SELECT 'Table structure check completed!' as result;