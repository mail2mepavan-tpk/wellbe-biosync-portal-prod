-- Check for duplicate events in August 2025
-- This will help identify why there are multiple events on the same dates

-- Count events by date in August 2025
WITH date_events AS (
    SELECT 
        DATE(start_date) as event_date,
        COUNT(*) as event_count,
        STRING_AGG(title, ', ' ORDER BY title) as event_titles
    FROM marketing_campaigns
    WHERE start_date >= '2025-08-01' 
    AND start_date < '2025-09-01'
    GROUP BY DATE(start_date)
    HAVING COUNT(*) > 1
    ORDER BY event_date
)
SELECT * FROM date_events;

-- Show all events in August 2025 with details
SELECT 
    id,
    title,
    event_type,
    DATE(start_date) as start,
    DATE(end_date) as end,
    created_by,
    created_at
FROM marketing_campaigns
WHERE start_date >= '2025-08-01' 
AND start_date < '2025-09-01'
ORDER BY start_date, title;

-- Check for exactly duplicate events (same title and dates)
SELECT 
    title,
    DATE(start_date) as start_date,
    DATE(end_date) as end_date,
    COUNT(*) as duplicate_count
FROM marketing_campaigns
GROUP BY title, DATE(start_date), DATE(end_date)
HAVING COUNT(*) > 1
ORDER BY COUNT(*) DESC, start_date;