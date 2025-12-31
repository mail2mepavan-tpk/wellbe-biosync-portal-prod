-- Add IV of the Week Specials for Full Year (Corrected)
-- Ensures Monday-Sunday weeks starting from next Monday
-- 6-week rotation: L-Arginine → L-Carnitine → L-Glutamine → L-Lysine → L-Proline → L-Taurine

-- First, let's clean up any existing IV of the Week entries to avoid duplicates
DELETE FROM marketing_campaigns WHERE title LIKE 'IV of the Week%' AND created_by = 'system';

-- Also clean up any related reminders
DELETE FROM marketing_reminders 
WHERE campaign_id IN (
    SELECT id FROM marketing_campaigns 
    WHERE title LIKE 'IV of the Week%' AND created_by = 'system'
);

-- Calculate next Monday as starting point
DO $$
DECLARE
    start_monday DATE;
    current_week_start DATE;
    current_week_end DATE;
    end_date DATE;
    week_counter INTEGER := 0;
    amino_acids TEXT[] := ARRAY[
        'L-Arginine',
        'L-Carnitine', 
        'L-Glutamine',
        'L-Lysine',
        'L-Proline',
        'L-Taurine'
    ];
    benefits TEXT[] := ARRAY[
        'Supports nitric oxide production for improved blood flow, may enhance exercise performance, and promotes cardiovascular health.',
        'Helps transport fatty acids into cells for energy, supports fat metabolism, may improve endurance, and aids in recovery.',
        'Essential for muscle recovery, supports immune function, and promotes gut health by fueling intestinal cells.',
        'Supports collagen production, aids in calcium absorption for bone health, and may help reduce frequency of cold sores.',
        'Key component of collagen for joint and skin health, supports tissue repair, and may improve skin elasticity.',
        'Supports cardiovascular health, aids electrolyte balance, promotes nervous system function, and may improve exercise performance.'
    ];
    current_amino TEXT;
    current_benefit TEXT;
    campaign_id UUID;
BEGIN
    -- Start from Monday, August 18, 2025
    start_monday := '2025-08-18'::DATE;
    
    -- Set end date for one year of events
    end_date := start_monday + INTERVAL '52 weeks';
    
    -- Initialize current week
    current_week_start := start_monday;
    
    -- Generate events for 52 weeks
    WHILE current_week_start < end_date LOOP
        -- Calculate which amino acid we're on (1-indexed for PostgreSQL arrays)
        current_amino := amino_acids[(week_counter % 6) + 1];
        current_benefit := benefits[(week_counter % 6) + 1];
        
        -- Calculate end date (Sunday of the same week)
        current_week_end := current_week_start + INTERVAL '6 days';
        
        -- Insert the campaign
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
            'IV of the Week – ' || current_amino || ' – $100',
            'Special: ' || current_amino || ' IV of the Week – $100' || E'\n' ||
            'Bag: 250 mL + 0.5 mL ' || current_amino || E'\n' ||
            'Benefits: ' || current_benefit,
            current_week_start::TIMESTAMP,
            current_week_end::TIMESTAMP + INTERVAL '23 hours 59 minutes 59 seconds',
            'special',
            'scheduled',
            'all',
            'system',
            true
        ) RETURNING id INTO campaign_id;
        
        -- Add reminders for this campaign
        -- Friday before reminder (3 days before Monday)
        INSERT INTO marketing_reminders (
            campaign_id,
            reminder_minutes,
            reminder_type,
            created_by
        ) VALUES (
            campaign_id,
            4320, -- 72 hours = 3 days (Friday if event starts Monday)
            'browser',
            'system'
        );
        
        -- Sunday night reminder (8 hours before Monday start)
        INSERT INTO marketing_reminders (
            campaign_id,
            reminder_minutes,
            reminder_type,
            created_by
        ) VALUES (
            campaign_id,
            480, -- 8 hours (Sunday night for Monday morning)
            'browser',
            'system'
        );
        
        -- Move to next week
        current_week_start := current_week_start + INTERVAL '7 days';
        week_counter := week_counter + 1;
    END LOOP;
    
    -- Output summary
    RAISE NOTICE 'Created % weeks of IV specials starting from %', week_counter, start_monday;
END $$;

-- Verify the entries were created correctly
SELECT 
    title,
    to_char(start_date, 'Day, Mon DD, YYYY') as start_date,
    to_char(end_date, 'Day, Mon DD, YYYY') as end_date,
    EXTRACT(DOW FROM start_date) as start_dow,
    EXTRACT(DOW FROM end_date) as end_dow,
    event_type,
    all_day,
    status
FROM marketing_campaigns
WHERE title LIKE 'IV of the Week%'
ORDER BY start_date
LIMIT 12; -- Show first 12 weeks to verify pattern

-- Show reminder counts
SELECT 
    'Total IV Special Events' as metric,
    COUNT(*) as count
FROM marketing_campaigns
WHERE title LIKE 'IV of the Week%'
UNION ALL
SELECT 
    'Total Reminders Created' as metric,
    COUNT(*) as count
FROM marketing_reminders
WHERE campaign_id IN (
    SELECT id FROM marketing_campaigns 
    WHERE title LIKE 'IV of the Week%'
);