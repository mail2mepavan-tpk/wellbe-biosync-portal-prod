-- Add specials for the current week (August 12-18, 2025)
-- Since the regular schedule starts August 18/19, let's add this week's specials

-- IV of the Week for current week (Aug 12-18)
INSERT INTO marketing_campaigns (title, description, event_type, start_date, end_date, location, all_day, status, created_by)
VALUES (
    'IV of the Week – L-Arginine',
    '$100 | 250 mL Saline Bag + 0.5 mL L-Arginine

• Supports nitric oxide production for improved blood flow
• May enhance exercise performance
• Promotes cardiovascular health',
    'special',
    '2025-08-12'::timestamptz,
    '2025-08-18'::timestamptz,
    'all',
    true,
    'scheduled',
    'admin@bewelllifestylecenters.com'
);

-- Shot of the Week for current week (Aug 12-18)
INSERT INTO marketing_campaigns (title, description, event_type, start_date, end_date, location, all_day, status, created_by)
VALUES (
    'Shot of the Week – Vitamin D',
    '$35 | Weekly Shot Special

• Supports immune function
• Strengthens bones and teeth  
• Improves mood and energy',
    'special',
    '2025-08-12'::timestamptz,
    '2025-08-18'::timestamptz,
    'all',
    true,
    'scheduled',
    'admin@bewelllifestylecenters.com'
);

-- Query to verify
SELECT id, title, event_type, start_date, end_date 
FROM marketing_campaigns 
WHERE event_type = 'special' 
AND start_date <= CURRENT_DATE 
AND end_date >= CURRENT_DATE
ORDER BY start_date;