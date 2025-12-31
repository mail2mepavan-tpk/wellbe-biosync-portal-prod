-- Add IV of the Week Specials for Full Year
-- Starting from Monday August 19, 2025
-- 6-week rotation: L-Arginine → L-Carnitine → L-Glutamine → L-Lysine → L-Proline → L-Taurine

-- First, let's clean up any existing IV of the Week entries to avoid duplicates
DELETE FROM marketing_campaigns WHERE title LIKE 'IV of the Week%' AND created_by = 'system';

-- Create a function to generate all IV specials for a year
DO $$
DECLARE
    start_date DATE := '2025-08-19'; -- Starting Monday
    current_date DATE := '2025-08-19';
    end_year DATE := '2026-08-31'; -- Run through August 2026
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
    event_end_date DATE;
    campaign_id UUID;
BEGIN
    WHILE current_date < end_year LOOP
        -- Calculate which amino acid we're on (1-indexed for PostgreSQL arrays)
        current_amino := amino_acids[(week_counter % 6) + 1];
        current_benefit := benefits[(week_counter % 6) + 1];
        
        -- Calculate end date (Sunday of the same week)
        event_end_date := current_date + INTERVAL '6 days';
        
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
            current_date::TIMESTAMP,
            (event_end_date::TIMESTAMP + INTERVAL '23 hours 59 minutes 59 seconds'),
            'special',
            'scheduled',
            'all',
            'system',
            true
        ) RETURNING id INTO campaign_id;
        
        -- Add reminders for this campaign
        -- Friday before reminder (3 days before if starts Monday)
        INSERT INTO marketing_reminders (
            campaign_id,
            reminder_minutes,
            reminder_type,
            created_by
        ) VALUES (
            campaign_id,
            4320, -- 72 hours = 3 days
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
            480, -- 8 hours
            'browser',
            'system'
        );
        
        -- Move to next week
        current_date := current_date + INTERVAL '7 days';
        week_counter := week_counter + 1;
    END LOOP;
END $$;

-- Verify the entries were created
SELECT 
    title,
    to_char(start_date, 'Mon DD, YYYY') as start_date,
    to_char(end_date, 'Mon DD, YYYY') as end_date,
    event_type,
    status
FROM marketing_campaigns
WHERE title LIKE 'IV of the Week%'
ORDER BY start_date
LIMIT 12; -- Show first 12 weeks