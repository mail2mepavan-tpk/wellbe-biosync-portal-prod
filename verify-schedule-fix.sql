-- Verify the schedule fix was applied correctly
SELECT 
    name,
    jsonb_path_query(
        service_assignments, 
        '$[*].locations[*] ? (@.location == "UWM").daily_schedule.tuesday'
    ) as uwm_tuesday_schedule
FROM staff 
WHERE name = 'Silvio Cozzetto';

-- Expected result: {"end_time": "11:15", "is_off": false, "start_time": "08:00"}