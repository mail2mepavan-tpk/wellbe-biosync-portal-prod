-- Check column types for marketing_campaigns table
-- This helps verify if we're dealing with DATE or TIMESTAMP columns

SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'marketing_campaigns'
AND column_name IN ('start_date', 'end_date', 'created_at', 'updated_at')
ORDER BY ordinal_position;

-- Check a sample of data to see the actual format
SELECT 
    id,
    title,
    start_date,
    end_date,
    recurring_group,
    event_type,
    pg_typeof(start_date) as start_date_type,
    pg_typeof(end_date) as end_date_type
FROM marketing_campaigns
LIMIT 5;

-- Check if any recurring_group values are NULL (which would break future/all deletes)
SELECT 
    COUNT(*) as total_events,
    COUNT(recurring_group) as with_recurring_group,
    COUNT(*) - COUNT(recurring_group) as missing_recurring_group
FROM marketing_campaigns;

-- Show events that should have recurring_group but don't
SELECT 
    id,
    title,
    start_date,
    recurring_pattern,
    recurring_group
FROM marketing_campaigns
WHERE recurring_pattern IS NOT NULL 
AND recurring_pattern != 'none'
AND recurring_group IS NULL;