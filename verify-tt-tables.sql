-- Verify Total Transformation table structure
-- Run this to see what tables and columns exist

-- 1. Check if tt_structured_plans exists
SELECT EXISTS (
  SELECT FROM information_schema.tables 
  WHERE table_schema = 'public' 
  AND table_name = 'tt_structured_plans'
) as structured_plans_exists;

-- 2. Check if tt_plan_generation_log exists
SELECT EXISTS (
  SELECT FROM information_schema.tables 
  WHERE table_schema = 'public' 
  AND table_name = 'tt_plan_generation_log'
) as generation_log_exists;

-- 3. Check master_patients columns (to see if TT columns exist)
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'master_patients'
AND column_name LIKE 'tt_%'
ORDER BY column_name;

-- 4. List all TT-related tables
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_name LIKE 'tt_%'
ORDER BY table_name;

-- 5. Check tt_intakes structure
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'tt_intakes'
ORDER BY ordinal_position;