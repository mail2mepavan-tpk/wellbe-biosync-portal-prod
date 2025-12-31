-- Check all columns in the appointments table
SELECT 
    column_name,
    data_type,
    character_maximum_length,
    is_nullable,
    column_default
FROM 
    information_schema.columns
WHERE 
    table_schema = 'public' 
    AND table_name = 'appointments'
ORDER BY 
    ordinal_position;

-- Also check if the table exists
SELECT 
    table_name,
    table_type
FROM 
    information_schema.tables
WHERE 
    table_schema = 'public' 
    AND table_name = 'appointments';

-- Check indexes on appointments table
SELECT 
    indexname,
    indexdef
FROM 
    pg_indexes
WHERE 
    tablename = 'appointments';