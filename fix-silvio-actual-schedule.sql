-- FIX SILVIO'S ACTUAL UWM SCHEDULE
-- Based on calendar screenshot: UWM only on Tuesday & Thursday 8:00 AM - 11:15 AM

-- Update Silvio's service_assignments with his ACTUAL schedule
UPDATE staff 
SET service_assignments = '[
  {
    "service_id": "' || (SELECT id FROM services WHERE name = 'Chiropractic Adjustment' LIMIT 1) || '",
    "locations": [
      {
        "location": "Birmingham", 
        "schedule": {
          "monday": {"start": "08:00", "end": "17:00"},
          "tuesday": {"start": "08:00", "end": "17:00"},
          "wednesday": {"start": "08:00", "end": "17:00"},
          "thursday": {"start": "08:00", "end": "17:00"},
          "friday": {"start": "08:00", "end": "17:00"},
          "saturday": {"start": "09:00", "end": "13:00"}
        }
      },
      {
        "location": "UWM",
        "schedule": {
          "tuesday": {"start": "08:00", "end": "11:15"},
          "thursday": {"start": "08:00", "end": "11:15"}
        }
      }
    ]
  }
]'::jsonb
WHERE name = 'Silvio Cozzetto' OR full_name = 'Silvio Cozzetto';

-- Verify the update
SELECT 
    name,
    service_assignments -> 0 -> 'locations' -> 1 -> 'location' as uwm_location,
    service_assignments -> 0 -> 'locations' -> 1 -> 'schedule' -> 'tuesday' as tuesday_schedule,
    service_assignments -> 0 -> 'locations' -> 1 -> 'schedule' -> 'thursday' as thursday_schedule,
    service_assignments -> 0 -> 'locations' -> 1 -> 'schedule' -> 'monday' as monday_schedule_should_be_null
FROM staff 
WHERE name = 'Silvio Cozzetto' OR full_name = 'Silvio Cozzetto';