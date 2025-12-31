-- Check if master_patient_labs table exists and show its structure

-- 1. Check if table exists
SELECT 
    tablename,
    schemaname,
    hasindexes,
    hasrules,
    hastriggers
FROM pg_tables 
WHERE tablename = 'master_patient_labs';

-- 2. Show table columns and their properties
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default,
    character_maximum_length
FROM information_schema.columns
WHERE table_name = 'master_patient_labs'
ORDER BY ordinal_position;

-- 3. Show indexes
SELECT 
    indexname,
    indexdef
FROM pg_indexes
WHERE tablename = 'master_patient_labs';

-- 4. Show foreign key constraints
SELECT
    conname AS constraint_name,
    conrelid::regclass AS table_name,
    confrelid::regclass AS referenced_table,
    a.attname AS column_name,
    af.attname AS referenced_column
FROM pg_constraint c
JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY(c.conkey)
JOIN pg_attribute af ON af.attrelid = c.confrelid AND af.attnum = ANY(c.confkey)
WHERE c.contype = 'f' 
AND c.conrelid::regclass::text = 'master_patient_labs';

-- 5. Check RLS policies
SELECT 
    policyname,
    permissive,
    roles,
    cmd,
    qual
FROM pg_policies
WHERE tablename = 'master_patient_labs';

-- 6. Count existing records
SELECT COUNT(*) as total_labs FROM master_patient_labs;

-- 7. Sample data (if any)
SELECT 
    id,
    patient_id,
    lab_name,
    lab_date,
    created_at
FROM master_patient_labs
ORDER BY created_at DESC
LIMIT 5;