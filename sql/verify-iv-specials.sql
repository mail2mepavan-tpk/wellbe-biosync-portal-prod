-- Verify IV of the Week Specials Setup
-- This script checks the current state and shows any issues

-- 1. Check existing IV specials
SELECT 
    'Current IV Specials in Database' as check_type,
    COUNT(*) as count,
    MIN(start_date) as earliest,
    MAX(start_date) as latest
FROM marketing_campaigns
WHERE title LIKE 'IV of the Week%';

-- 2. Check for any that don't start on Monday or end on Sunday
SELECT 
    title,
    start_date,
    end_date,
    to_char(start_date, 'Day') as start_day,
    to_char(end_date, 'Day') as end_day,
    CASE 
        WHEN EXTRACT(DOW FROM start_date) != 1 THEN 'ERROR: Not starting on Monday'
        WHEN EXTRACT(DOW FROM end_date) != 0 THEN 'ERROR: Not ending on Sunday'
        ELSE 'OK'
    END as status
FROM marketing_campaigns
WHERE title LIKE 'IV of the Week%'
AND (
    EXTRACT(DOW FROM start_date) != 1 OR 
    EXTRACT(DOW FROM end_date) != 0
)
LIMIT 10;

-- 3. Check rotation order for first 12 weeks
WITH numbered_events AS (
    SELECT 
        title,
        start_date,
        ROW_NUMBER() OVER (ORDER BY start_date) - 1 as week_num,
        CASE ((ROW_NUMBER() OVER (ORDER BY start_date) - 1) % 6)
            WHEN 0 THEN 'L-Arginine'
            WHEN 1 THEN 'L-Carnitine'
            WHEN 2 THEN 'L-Glutamine'
            WHEN 3 THEN 'L-Lysine'
            WHEN 4 THEN 'L-Proline'
            WHEN 5 THEN 'L-Taurine'
        END as expected_amino
    FROM marketing_campaigns
    WHERE title LIKE 'IV of the Week%'
    ORDER BY start_date
    LIMIT 12
)
SELECT 
    week_num + 1 as week,
    to_char(start_date, 'Mon DD, YYYY') as start_date,
    title,
    expected_amino,
    CASE 
        WHEN title LIKE '%' || expected_amino || '%' THEN '✓ Correct'
        ELSE '✗ WRONG - Should be ' || expected_amino
    END as rotation_check
FROM numbered_events;

-- 4. Check for gaps or overlaps
WITH week_pairs AS (
    SELECT 
        title as current_week,
        start_date,
        end_date,
        LEAD(start_date) OVER (ORDER BY start_date) as next_start,
        LEAD(title) OVER (ORDER BY start_date) as next_week
    FROM marketing_campaigns
    WHERE title LIKE 'IV of the Week%'
)
SELECT 
    current_week,
    to_char(end_date, 'Mon DD') || ' to ' || to_char(next_start, 'Mon DD') as date_gap,
    CASE 
        WHEN next_start IS NULL THEN 'Last event'
        WHEN DATE(next_start) = DATE(end_date) + 1 THEN '✓ Continuous'
        WHEN DATE(next_start) > DATE(end_date) + 1 THEN '✗ GAP: ' || (DATE(next_start) - DATE(end_date) - 1) || ' days'
        ELSE '✗ OVERLAP'
    END as continuity_check
FROM week_pairs
WHERE next_start IS NOT NULL 
AND DATE(next_start) != DATE(end_date) + 1
LIMIT 10;

-- 5. Check reminders
SELECT 
    mc.title,
    COUNT(mr.id) as reminder_count,
    STRING_AGG(
        CASE mr.reminder_minutes
            WHEN 4320 THEN 'Friday prep (3 days)'
            WHEN 480 THEN 'Sunday night (8 hrs)'
            ELSE mr.reminder_minutes || ' min'
        END, 
        ', ' ORDER BY mr.reminder_minutes DESC
    ) as reminders
FROM marketing_campaigns mc
LEFT JOIN marketing_reminders mr ON mc.id = mr.campaign_id
WHERE mc.title LIKE 'IV of the Week%'
GROUP BY mc.id, mc.title
HAVING COUNT(mr.id) != 2
LIMIT 10;

-- 6. Summary dashboard
SELECT 
    'IV Special Events' as metric,
    COUNT(*) as count
FROM marketing_campaigns
WHERE title LIKE 'IV of the Week%'
UNION ALL
SELECT 
    'Events with correct day range (Mon-Sun)' as metric,
    COUNT(*) as count
FROM marketing_campaigns
WHERE title LIKE 'IV of the Week%'
AND EXTRACT(DOW FROM start_date) = 1
AND EXTRACT(DOW FROM end_date) = 0
UNION ALL
SELECT 
    'Events with 2 reminders' as metric,
    COUNT(DISTINCT mc.id) as count
FROM marketing_campaigns mc
JOIN marketing_reminders mr ON mc.id = mr.campaign_id
WHERE mc.title LIKE 'IV of the Week%'
GROUP BY mc.id
HAVING COUNT(mr.id) = 2;