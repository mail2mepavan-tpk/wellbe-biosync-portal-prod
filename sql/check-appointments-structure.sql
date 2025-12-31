-- Check the structure of the existing appointments table
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM 
    information_schema.columns
WHERE 
    table_name = 'appointments'
ORDER BY 
    ordinal_position;

-- If you need to see a sample row to understand the structure:
SELECT * FROM appointments LIMIT 1;