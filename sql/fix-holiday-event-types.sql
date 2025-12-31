-- Fix holiday event types - change from 'promotion' to 'holiday'
-- All U.S. holidays should be type 'holiday' not 'promotion'

UPDATE marketing_campaigns
SET event_type = 'holiday'
WHERE event_type = 'promotion'
AND (
    title LIKE '%New Year%' OR
    title LIKE '%Martin Luther King%' OR
    title LIKE '%Presidents Day%' OR
    title LIKE '%Memorial Day%' OR
    title LIKE '%Juneteenth%' OR
    title LIKE '%Independence Day%' OR
    title LIKE '%Labor Day%' OR
    title LIKE '%Columbus Day%' OR
    title LIKE '%Veterans Day%' OR
    title LIKE '%Thanksgiving%' OR
    title LIKE '%Christmas%'
);

-- Verify the update
SELECT title, event_type, start_date 
FROM marketing_campaigns 
WHERE title LIKE '%Day%'
ORDER BY start_date;