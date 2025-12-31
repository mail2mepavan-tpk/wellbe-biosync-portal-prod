-- Check the actual column names in patient_checkins table
SELECT 
    column_name,
    data_type,
    character_maximum_length
FROM 
    information_schema.columns
WHERE 
    table_name = 'patient_checkins'
    AND table_schema = 'public'
ORDER BY 
    ordinal_position;
