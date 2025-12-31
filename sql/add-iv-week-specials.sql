-- Add IV of the Week Specials to Marketing Calendar
-- Starting from next Monday (August 19, 2025)
-- Category: Special
-- Rotation: L-Arginine → L-Carnitine → L-Glutamine → L-Lysine → L-Proline → L-Taurine → Repeat

-- Week 1: L-Arginine (Aug 19-25, 2025)
INSERT INTO marketing_campaigns (
    title, 
    description, 
    start_date, 
    end_date, 
    event_type, 
    status, 
    location, 
    created_by,
    all_day
) VALUES (
    'IV of the Week – L-Arginine – $100',
    E'Special: L-Arginine IV of the Week – $100\nBag: 250 mL + 0.5 mL L-Arginine\nBenefits: Supports nitric oxide production for improved blood flow, may enhance exercise performance, and promotes cardiovascular health.',
    '2025-08-19 00:00:00',
    '2025-08-25 23:59:59',
    'special',
    'scheduled',
    'all',
    'system',
    true
);

-- Week 2: L-Carnitine (Aug 26 - Sep 1, 2025)
INSERT INTO marketing_campaigns (
    title, 
    description, 
    start_date, 
    end_date, 
    event_type, 
    status, 
    location, 
    created_by,
    all_day
) VALUES (
    'IV of the Week – L-Carnitine – $100',
    E'Special: L-Carnitine IV of the Week – $100\nBag: 250 mL + 0.5 mL L-Carnitine\nBenefits: Helps transport fatty acids into cells for energy, supports fat metabolism, may improve endurance, and aids in recovery.',
    '2025-08-26 00:00:00',
    '2025-09-01 23:59:59',
    'special',
    'scheduled',
    'all',
    'system',
    true
);

-- Week 3: L-Glutamine (Sep 2-8, 2025)
INSERT INTO marketing_campaigns (
    title, 
    description, 
    start_date, 
    end_date, 
    event_type, 
    status, 
    location, 
    created_by,
    all_day
) VALUES (
    'IV of the Week – L-Glutamine – $100',
    E'Special: L-Glutamine IV of the Week – $100\nBag: 250 mL + 0.5 mL L-Glutamine\nBenefits: Essential for muscle recovery, supports immune function, and promotes gut health by fueling intestinal cells.',
    '2025-09-02 00:00:00',
    '2025-09-08 23:59:59',
    'special',
    'scheduled',
    'all',
    'system',
    true
);

-- Week 4: L-Lysine (Sep 9-15, 2025)
INSERT INTO marketing_campaigns (
    title, 
    description, 
    start_date, 
    end_date, 
    event_type, 
    status, 
    location, 
    created_by,
    all_day
) VALUES (
    'IV of the Week – L-Lysine – $100',
    E'Special: L-Lysine IV of the Week – $100\nBag: 250 mL + 0.5 mL L-Lysine\nBenefits: Supports collagen production, aids in calcium absorption for bone health, and may help reduce frequency of cold sores.',
    '2025-09-09 00:00:00',
    '2025-09-15 23:59:59',
    'special',
    'scheduled',
    'all',
    'system',
    true
);

-- Week 5: L-Proline (Sep 16-22, 2025)
INSERT INTO marketing_campaigns (
    title, 
    description, 
    start_date, 
    end_date, 
    event_type, 
    status, 
    location, 
    created_by,
    all_day
) VALUES (
    'IV of the Week – L-Proline – $100',
    E'Special: L-Proline IV of the Week – $100\nBag: 250 mL + 0.5 mL L-Proline\nBenefits: Key component of collagen for joint and skin health, supports tissue repair, and may improve skin elasticity.',
    '2025-09-16 00:00:00',
    '2025-09-22 23:59:59',
    'special',
    'scheduled',
    'all',
    'system',
    true
);

-- Week 6: L-Taurine (Sep 23-29, 2025)
INSERT INTO marketing_campaigns (
    title, 
    description, 
    start_date, 
    end_date, 
    event_type, 
    status, 
    location, 
    created_by,
    all_day
) VALUES (
    'IV of the Week – L-Taurine – $100',
    E'Special: L-Taurine IV of the Week – $100\nBag: 250 mL + 0.5 mL L-Taurine\nBenefits: Supports cardiovascular health, aids electrolyte balance, promotes nervous system function, and may improve exercise performance.',
    '2025-09-23 00:00:00',
    '2025-09-29 23:59:59',
    'special',
    'scheduled',
    'all',
    'system',
    true
);

-- Second rotation starting Sep 30
-- Week 7: L-Arginine (Sep 30 - Oct 6, 2025)
INSERT INTO marketing_campaigns (
    title, 
    description, 
    start_date, 
    end_date, 
    event_type, 
    status, 
    location, 
    created_by,
    all_day
) VALUES (
    'IV of the Week – L-Arginine – $100',
    E'Special: L-Arginine IV of the Week – $100\nBag: 250 mL + 0.5 mL L-Arginine\nBenefits: Supports nitric oxide production for improved blood flow, may enhance exercise performance, and promotes cardiovascular health.',
    '2025-09-30 00:00:00',
    '2025-10-06 23:59:59',
    'special',
    'scheduled',
    'all',
    'system',
    true
);

-- Continue pattern through end of year...
-- Adding reminders for the first few weeks as examples

-- Get the IDs of the first few events to add reminders
WITH first_events AS (
    SELECT id, title, start_date
    FROM marketing_campaigns
    WHERE title LIKE 'IV of the Week%'
    AND start_date >= '2025-08-19'
    ORDER BY start_date
    LIMIT 3
)
-- Add Friday before reminders (3 days before start)
INSERT INTO marketing_reminders (campaign_id, reminder_minutes, reminder_type, created_by)
SELECT 
    id,
    4320, -- 3 days before (Friday if event starts Monday)
    'browser',
    'system'
FROM first_events;

-- Add Sunday night reminders (8 hours before start)
WITH first_events AS (
    SELECT id, title, start_date
    FROM marketing_campaigns
    WHERE title LIKE 'IV of the Week%'
    AND start_date >= '2025-08-19'
    ORDER BY start_date
    LIMIT 3
)
INSERT INTO marketing_reminders (campaign_id, reminder_minutes, reminder_type, created_by)
SELECT 
    id,
    480, -- 8 hours before (Sunday night if event starts Monday morning)
    'browser',
    'system'
FROM first_events;