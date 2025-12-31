-- 🔥 CRITICAL FIX: Convert staff schedule data to NEW FORMAT that booking system expects
-- 
-- PROBLEM: Database has OLD "schedule" format but booking system reads NEW "daily_schedule" format
-- SOLUTION: Update all staff records to use consistent NEW format
--
-- Date: October 27, 2025
-- Context: User reported booking system shows 08:00-23:15 instead of actual staff schedules

-- 1. CHECK CURRENT DATABASE STATE
SELECT 
    name,
    service_assignments -> 0 -> 'locations' -> 0 -> 'schedule' as old_schedule_format,
    service_assignments -> 0 -> 'locations' -> 0 -> 'daily_schedule' as new_schedule_format
FROM staff 
WHERE service_assignments IS NOT NULL
AND name IN ('Silvio Cozzetto', 'Pontip Randall');

-- 2. CONVERT SILVIO'S DATA TO NEW FORMAT (UWM Tuesday 12:30-18:00 as shown in staff manager)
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
        "start_time": "12:30",
        "end_time": "18:00",
        "days": ["Tuesday", "Thursday"],
        "daily_schedule": {
          "monday": {"start_time": "09:00", "end_time": "17:00", "is_off": true},
          "tuesday": {"start_time": "12:30", "end_time": "18:00", "is_off": false},
          "wednesday": {"start_time": "09:00", "end_time": "17:00", "is_off": true},
          "thursday": {"start_time": "12:30", "end_time": "18:00", "is_off": false},
          "friday": {"start_time": "09:00", "end_time": "17:00", "is_off": true},
          "saturday": {"start_time": "09:00", "end_time": "17:00", "is_off": true},
          "sunday": {"start_time": "09:00", "end_time": "17:00", "is_off": true}
        }
      }
    ]
  }
]'::jsonb
WHERE name = 'Silvio Cozzetto';

-- 3. CONVERT PONTIP'S DATA TO NEW FORMAT
UPDATE staff 
SET service_assignments = '[
  {
    "service_id": "826707f5-c6ef-4b98-9bc9-f3c91b8b32fa",
    "locations": [
      {
        "location": "Birmingham",
        "start_time": "10:00", 
        "end_time": "18:00",
        "days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        "daily_schedule": {
          "monday": {"start_time": "10:00", "end_time": "18:00", "is_off": false},
          "tuesday": {"start_time": "09:00", "end_time": "15:00", "is_off": false},
          "wednesday": {"start_time": "11:00", "end_time": "19:00", "is_off": false},
          "thursday": {"start_time": "08:00", "end_time": "16:00", "is_off": false},
          "friday": {"start_time": "12:00", "end_time": "20:00", "is_off": false},
          "saturday": {"start_time": "09:00", "end_time": "13:00", "is_off": false},
          "sunday": {"start_time": "09:00", "end_time": "17:00", "is_off": true}
        }
      },
      {
        "location": "Berkley",
        "start_time": "10:00",
        "end_time": "18:00", 
        "days": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        "daily_schedule": {
          "monday": {"start_time": "14:00", "end_time": "18:00", "is_off": false},
          "tuesday": {"start_time": "10:00", "end_time": "16:00", "is_off": false},
          "wednesday": {"start_time": "09:00", "end_time": "13:00", "is_off": false},
          "thursday": {"start_time": "15:00", "end_time": "19:00", "is_off": false},
          "friday": {"start_time": "11:00", "end_time": "17:00", "is_off": false},
          "saturday": {"start_time": "09:00", "end_time": "17:00", "is_off": true},
          "sunday": {"start_time": "09:00", "end_time": "17:00", "is_off": true}
        }
      }
    ]
  }
]'::jsonb
WHERE name = 'Pontip Randall';

-- 4. VERIFY THE NEW FORMAT IS CORRECTLY APPLIED
SELECT 
    name,
    service_assignments -> 0 -> 'locations' -> 0 -> 'daily_schedule' -> 'tuesday' as tuesday_schedule_new,
    service_assignments -> 0 -> 'locations' -> 1 -> 'daily_schedule' -> 'tuesday' as tuesday_schedule_location2
FROM staff 
WHERE name IN ('Silvio Cozzetto', 'Pontip Randall');

-- 5. TEST SPECIFIC UWM TUESDAY SCHEDULE FOR SILVIO
SELECT 
    name,
    jsonb_path_query(
        service_assignments, 
        '$[*].locations[*] ? (@.location == "UWM").daily_schedule.tuesday'
    ) as uwm_tuesday_schedule
FROM staff 
WHERE name = 'Silvio Cozzetto';

-- Expected result: {"end_time": "18:00", "is_off": false, "start_time": "12:30"}