-- Check if tt_weekly_plans exists and what type it is
SELECT 
    schemaname,
    tablename as name,
    'table' as type
FROM pg_tables
WHERE tablename = 'tt_weekly_plans'
UNION ALL
SELECT 
    schemaname,
    viewname as name,
    'view' as type
FROM pg_views
WHERE viewname = 'tt_weekly_plans';

-- If it's a table, show its structure
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'tt_weekly_plans'
ORDER BY ordinal_position;