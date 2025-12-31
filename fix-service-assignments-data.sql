-- Fix service_assignments data for proper location-specific scheduling
-- This addresses the root issue where schedules aren't being read correctly

-- First, let's check current state of service assignments
SELECT 
    name,
    specialization,
    assigned_services,
    service_assignments,
    CASE 
        WHEN service_assignments IS NULL THEN 'NULL'
        WHEN service_assignments::text = '[]' THEN 'EMPTY ARRAY'
        ELSE 'HAS DATA'
    END as service_assignments_status
FROM staff 
WHERE name IN ('Silvio Cozzetto', 'Pontip Randall')
ORDER BY name;

-- Update Silvio's service_assignments with his actual UWM schedule
-- Based on the staff manager screenshot showing his UWM Chiropractic hours
UPDATE staff 
SET service_assignments = '[
  {
    "service_id": "ae2776d2-23eb-4479-a10b-d708b1b6d9c1",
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
          "monday": {"start": "12:00", "end": "15:00"},
          "tuesday": {"start": "09:00", "end": "16:00"},
          "wednesday": {"start": "13:00", "end": "17:00"},
          "thursday": {"start": "10:00", "end": "14:00"},
          "friday": {"start": "11:00", "end": "15:00"}
        }
      }
    ]
  }
]'::jsonb
WHERE name = 'Silvio Cozzetto';

-- Update Pontip's service_assignments with her actual schedule for all locations
-- This ensures her schedule data is properly stored
UPDATE staff 
SET service_assignments = '[
  {
    "service_id": "826707f5-c6ef-4b98-9bc9-f3c91b8b32fa",
    "locations": [
      {
        "location": "Birmingham",
        "schedule": {
          "monday": {"start": "10:00", "end": "18:00"},
          "tuesday": {"start": "09:00", "end": "15:00"},
          "wednesday": {"start": "11:00", "end": "19:00"},
          "thursday": {"start": "08:00", "end": "16:00"},
          "friday": {"start": "12:00", "end": "20:00"},
          "saturday": {"start": "09:00", "end": "13:00"}
        }
      },
      {
        "location": "Berkley",
        "schedule": {
          "monday": {"start": "14:00", "end": "18:00"},
          "tuesday": {"start": "10:00", "end": "16:00"},
          "wednesday": {"start": "09:00", "end": "13:00"},
          "thursday": {"start": "15:00", "end": "19:00"},
          "friday": {"start": "11:00", "end": "17:00"}
        }
      }
    ]
  }
]'::jsonb
WHERE name = 'Pontip Randall';

-- Verify the updates worked
SELECT 
    name,
    specialization,
    service_assignments
FROM staff 
WHERE name IN ('Silvio Cozzetto', 'Pontip Randall')
ORDER BY name;

-- Check that the JSON structure is valid and accessible
SELECT 
    name,
    service_assignments -> 0 -> 'service_id' as service_id,
    jsonb_array_length(service_assignments -> 0 -> 'locations') as location_count,
    service_assignments -> 0 -> 'locations' -> 0 -> 'location' as first_location,
    service_assignments -> 0 -> 'locations' -> 0 -> 'schedule' -> 'monday' as monday_schedule
FROM staff 
WHERE name IN ('Silvio Cozzetto', 'Pontip Randall')
ORDER BY name;