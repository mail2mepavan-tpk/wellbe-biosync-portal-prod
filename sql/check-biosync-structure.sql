-- Check the structure of biosync_reports table
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'biosync_reports'
ORDER BY ordinal_position;