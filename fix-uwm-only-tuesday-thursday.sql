-- Fix UWM schedule: ONLY Tuesday and Thursday checked, all other days OFF
-- Based on correct reading of checkmarks in staff manager interface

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
        "start_time": "08:00",
        "end_time": "11:15",
        "days": ["Tuesday", "Thursday"],
        "daily_schedule": {
          "monday": {"start_time": "08:00", "end_time": "11:15", "is_off": true},
          "tuesday": {"start_time": "08:00", "end_time": "11:15", "is_off": false},
          "wednesday": {"start_time": "08:00", "end_time": "11:15", "is_off": true},
          "thursday": {"start_time": "08:00", "end_time": "11:15", "is_off": false},
          "friday": {"start_time": "08:00", "end_time": "11:15", "is_off": true},
          "saturday": {"start_time": "08:00", "end_time": "11:15", "is_off": true},
          "sunday": {"start_time": "08:00", "end_time": "11:15", "is_off": true}
        }
      }
    ]
  }
]'::jsonb
WHERE name = 'Silvio Cozzetto';

-- Verify only Tuesday and Thursday show as available at UWM
SELECT 
    name,
    jsonb_path_query(service_assignments, '$[*].locations[*] ? (@.location == "UWM").daily_schedule.tuesday') as uwm_tuesday,
    jsonb_path_query(service_assignments, '$[*].locations[*] ? (@.location == "UWM").daily_schedule.thursday') as uwm_thursday,
    jsonb_path_query(service_assignments, '$[*].locations[*] ? (@.location == "UWM").daily_schedule.monday') as uwm_monday_should_be_off
FROM staff 
WHERE name = 'Silvio Cozzetto';