-- Verify Shot of the Week Specials
-- This query shows all Shot of the Week events ordered by date

SELECT 
    id,
    title,
    TO_CHAR(start_date, 'Mon DD') || ' - ' || TO_CHAR(end_date, 'Mon DD, YYYY') as week_range,
    CASE 
        WHEN title LIKE '%Vitamin D%' THEN '1. Vitamin D'
        WHEN title LIKE '%Vitamin B%' THEN '2. Vitamin B'
        WHEN title LIKE '%Vitamin C%' THEN '3. Vitamin C'
        WHEN title LIKE '%Biotin%' THEN '4. Biotin'
    END as rotation_order,
    status,
    array_length(locations, 1) as num_locations
FROM marketing_campaigns
WHERE title LIKE 'Shot of the Week%'
  AND start_date >= '2025-08-19'
ORDER BY start_date;

-- Count by vitamin type
SELECT 
    CASE 
        WHEN title LIKE '%Vitamin D%' THEN 'Vitamin D'
        WHEN title LIKE '%Vitamin B%' THEN 'Vitamin B'
        WHEN title LIKE '%Vitamin C%' THEN 'Vitamin C'
        WHEN title LIKE '%Biotin%' THEN 'Biotin'
    END as vitamin_type,
    COUNT(*) as count
FROM marketing_campaigns
WHERE title LIKE 'Shot of the Week%'
  AND start_date >= '2025-08-19'
GROUP BY vitamin_type
ORDER BY vitamin_type;

-- Check for any gaps or overlaps
WITH shot_weeks AS (
    SELECT 
        title,
        start_date,
        end_date,
        LEAD(start_date) OVER (ORDER BY start_date) as next_start
    FROM marketing_campaigns
    WHERE title LIKE 'Shot of the Week%'
      AND start_date >= '2025-08-19'
)
SELECT 
    title,
    TO_CHAR(start_date, 'YYYY-MM-DD') as start_date,
    TO_CHAR(end_date, 'YYYY-MM-DD') as end_date,
    TO_CHAR(next_start, 'YYYY-MM-DD') as next_start,
    CASE 
        WHEN next_start IS NULL THEN 'Last event'
        WHEN next_start = end_date + 1 THEN 'OK - Continuous'
        WHEN next_start > end_date + 1 THEN 'GAP DETECTED!'
        WHEN next_start < end_date + 1 THEN 'OVERLAP DETECTED!'
    END as status
FROM shot_weeks
ORDER BY start_date;