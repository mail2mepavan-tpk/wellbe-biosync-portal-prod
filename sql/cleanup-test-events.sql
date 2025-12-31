-- Cleanup test/duplicate events
-- Run these queries to identify and remove unwanted events

-- 1. Show all recurring test events (likely created during testing)
SELECT 
    id,
    title,
    event_type,
    DATE(start_date) as start_date,
    DATE(end_date) as end_date,
    recurring_pattern,
    recurring_group,
    created_by,
    created_at
FROM marketing_campaigns
WHERE recurring_pattern IS NOT NULL 
AND recurring_pattern != 'none'
ORDER BY created_at DESC, start_date;

-- 2. Delete specific test events by title pattern
-- Uncomment and modify as needed:
/*
DELETE FROM marketing_campaigns
WHERE title LIKE '%Test%'
OR title LIKE '%test%';
*/

-- 3. Delete events created by specific user in last hour (for testing cleanup)
-- Uncomment and modify email/timeframe as needed:
/*
DELETE FROM marketing_campaigns
WHERE created_by = 'your-email@example.com'
AND created_at > NOW() - INTERVAL '1 hour';
*/

-- 4. Delete all events in a recurring group
-- Uncomment and replace with actual recurring_group value:
/*
DELETE FROM marketing_campaigns
WHERE recurring_group = 'Event Title-1234567890';
*/

-- 5. Keep only the official IV specials and holidays
-- This will delete everything except system-created events
-- BE VERY CAREFUL WITH THIS ONE:
/*
DELETE FROM marketing_campaigns
WHERE created_by != 'system';
*/

-- 6. Show event count by type and creator
SELECT 
    event_type,
    created_by,
    COUNT(*) as event_count
FROM marketing_campaigns
GROUP BY event_type, created_by
ORDER BY event_count DESC;