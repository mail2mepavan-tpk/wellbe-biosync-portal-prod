-- Remove duplicate holidays from marketing_campaigns
-- This keeps only one copy of each holiday based on title and start_date

-- First, let's see the duplicates
SELECT title, start_date, COUNT(*) as count
FROM marketing_campaigns
WHERE event_type = 'promotion'
GROUP BY title, start_date
HAVING COUNT(*) > 1
ORDER BY start_date;

-- Delete duplicates, keeping only one of each
DELETE FROM marketing_campaigns
WHERE id IN (
    SELECT id FROM (
        SELECT id,
               ROW_NUMBER() OVER (PARTITION BY title, start_date ORDER BY created_at ASC) as rn
        FROM marketing_campaigns
        WHERE event_type = 'promotion'
    ) t
    WHERE t.rn > 1
);

-- Verify we now have exactly 22 holidays
SELECT COUNT(*) as total_holidays FROM marketing_campaigns WHERE event_type = 'promotion';