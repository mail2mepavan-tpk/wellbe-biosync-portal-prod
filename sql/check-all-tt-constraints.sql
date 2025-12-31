-- Check all constraints on tt_intakes table
-- Date: August 17, 2025

-- List all constraints on tt_intakes table
SELECT 
    conname AS constraint_name,
    pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conrelid = 'tt_intakes'::regclass
ORDER BY conname;

-- Show column information including data types
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE 
    table_schema = 'public' 
    AND table_name = 'tt_intakes'
ORDER BY ordinal_position;