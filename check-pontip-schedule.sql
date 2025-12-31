-- CHECK PONTIP'S CURRENT SCHEDULE IN DATABASE

-- First, check if Pontip exists and what data she has
SELECT 
    name,
    full_name,
    specialization,
    assigned_services,
    assigned_locations,
    service_assignments,
    active
FROM staff 
WHERE name ILIKE '%pontip%' OR full_name ILIKE '%pontip%';

-- Check if service_assignments column exists and has data
SELECT 
    name,
    CASE 
        WHEN service_assignments IS NULL THEN 'NULL'
        WHEN service_assignments::text = '[]' THEN 'EMPTY ARRAY'
        WHEN jsonb_array_length(service_assignments) = 0 THEN 'ZERO LENGTH'
        ELSE 'HAS DATA (' || jsonb_array_length(service_assignments)::text || ' assignments)'
    END as service_assignments_status,
    service_assignments
FROM staff 
WHERE name ILIKE '%pontip%' OR full_name ILIKE '%pontip%';

-- If she has service_assignments, check the Berkley Thursday schedule specifically
SELECT 
    name,
    service_assignments -> 0 -> 'locations' -> 1 -> 'location' as berkley_location,
    service_assignments -> 0 -> 'locations' -> 1 -> 'schedule' -> 'thursday' as thursday_berkley_schedule
FROM staff 
WHERE (name ILIKE '%pontip%' OR full_name ILIKE '%pontip%')
AND service_assignments IS NOT NULL 
AND service_assignments != '[]'::jsonb;