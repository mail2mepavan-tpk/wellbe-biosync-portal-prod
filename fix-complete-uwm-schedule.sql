-- Fix complete UWM schedule to match staff manager exactly
-- Based on screenshot analysis: UWM has different schedules for different days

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
          "monday": {"start_time": "08:00", "end_time": "17:00", "is_off": false},
          "tuesday": {"start_time": "08:00", "end_time": "17:00", "is_off": false},
          "wednesday": {"start_time": "08:00", "end_time": "17:00", "is_off": false},
          "thursday": {"start_time": "08:00", "end_time": "17:00", "is_off": false},
          "friday": {"start_time": "08:00", "end_time": "17:00", "is_off": false},
          "saturday": {"start_time": "08:00", "end_time": "17:00", "is_off": true},
          "sunday": {"start_time": "08:00", "end_time": "17:00", "is_off": true}
        }
      },
      {
        "location": "UWM", 
        "start_time": "09:00",
        "end_time": "17:00",
        "days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        "daily_schedule": {
          "monday": {"start_time": "09:00", "end_time": "17:00", "is_off": false},
          "tuesday": {"start_time": "08:00", "end_time": "11:15", "is_off": false},
          "wednesday": {"start_time": "09:00", "end_time": "17:00", "is_off": false},
          "thursday": {"start_time": "08:00", "end_time": "11:15", "is_off": false},
          "friday": {"start_time": "09:00", "end_time": "17:00", "is_off": false},
          "saturday": {"start_time": "09:00", "end_time": "17:00", "is_off": false},
          "sunday": {"start_time": "09:00", "end_time": "17:00", "is_off": false}
        }
      }
    ]
  }
]'::jsonb
WHERE name = 'Silvio Cozzetto';

-- Verify the complete schedule
SELECT 
    name,
    jsonb_path_query(service_assignments, '$[*].locations[*] ? (@.location == "UWM").daily_schedule') as uwm_complete_schedule
FROM staff 
WHERE name = 'Silvio Cozzetto';