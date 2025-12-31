-- Check ALL columns in patient_check_ins table
SELECT 
    ordinal_position,
    column_name, 
    data_type,
    is_nullable,
    column_default
FROM 
    information_schema.columns 
WHERE 
    table_name = 'patient_check_ins'
ORDER BY 
    ordinal_position;