-- Fix Silvio's UWM schedule to match the staff manager interface exactly
-- Based on screenshot: UWM Tuesday should be 11:15 AM - 6:00 PM, not 12:30-18:00

UPDATE staff 
SET service_assignments = '[
  {
    "service_id": "ae2776d2-23eb-4479-a10b-d708b1b6d9c1",
    "locations": [
      {
        "location": "Birmingham",
        "start_time": "08:00",
        "end_time": "17:00",
        "days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        "daily_schedule": {
          "monday": {"start_time": "08:00", "end_time": "15:00", "is_off": false},
          "tuesday": {"start_time": "08:00", "end_time": "17:00", "is_off": false},
          "wednesday": {"start_time": "08:00", "end_time": "15:00", "is_off": false},
          "thursday": {"start_time": "08:00", "end_time": "17:00", "is_off": false},
          "friday": {"start_time": "08:00", "end_time": "15:00", "is_off": false},
          "saturday": {"start_time": "08:00", "end_time": "17:00", "is_off": true},
          "sunday": {"start_time": "08:00", "end_time": "17:00", "is_off": true}
        }
      },
      {
        "location": "UWM", 
        "start_time": "11:15",
        "end_time": "18:00",
        "days": ["Tuesday", "Thursday"],
        "daily_schedule": {
          "monday": {"start_time": "08:00", "end_time": "15:00", "is_off": false},
          "tuesday": {"start_time": "11:15", "end_time": "18:00", "is_off": false},
          "wednesday": {"start_time": "08:00", "end_time": "15:00", "is_off": false},
          "thursday": {"start_time": "11:15", "end_time": "18:00", "is_off": false},
          "friday": {"start_time": "08:00", "end_time": "15:00", "is_off": false},
          "saturday": {"start_time": "08:00", "end_time": "17:00", "is_off": true},
          "sunday": {"start_time": "08:00", "end_time": "17:00", "is_off": true}
        }
      }
    ]
  }
]'::jsonb
WHERE name = 'Silvio Cozzetto';

-- Verify the fix
SELECT 
    name,
    jsonb_path_query(
        service_assignments, 
        '$[*].locations[*] ? (@.location == "UWM").daily_schedule.tuesday'
    ) as uwm_tuesday_schedule
FROM staff 
WHERE name = 'Silvio Cozzetto';

-- Expected result: {"end_time": "18:00", "is_off": false, "start_time": "11:15"}