-- Check the schema of cafe_orders table
SELECT 
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'cafe_orders' 
    AND table_schema = 'public'
ORDER BY ordinal_position;