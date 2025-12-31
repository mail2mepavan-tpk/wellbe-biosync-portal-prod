-- Debug Staff Members and Providers
-- Run these queries in Supabase SQL Editor to investigate Rachel and other providers

-- 1. Show all columns in staff_members table
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'staff_members'
ORDER BY ordinal_position;

-- 2. Get all staff members (active and inactive)
SELECT 
    id, 
    first_name, 
    last_name, 
    CONCAT(first_name, ' ', last_name) as full_name,
    email, 
    role, 
    location, 
    is_active,
    color,
    created_at,
    service_assignments
FROM staff_members
ORDER BY first_name, last_name;

-- 3. Search for Rachel specifically
SELECT 
    id, 
    first_name, 
    last_name, 
    CONCAT(first_name, ' ', last_name) as full_name,
    email, 
    role, 
    location, 
    is_active,
    service_assignments
FROM staff_members
WHERE 
    LOWER(first_name) LIKE '%rachel%' 
    OR LOWER(last_name) LIKE '%rachel%'
    OR LOWER(email) LIKE '%rachel%';

-- 4. Get active staff by location
SELECT 
    location,
    COUNT(*) as staff_count,
    STRING_AGG(CONCAT(first_name, ' ', last_name), ', ') as staff_names
FROM staff_members
WHERE is_active = true
GROUP BY location
ORDER BY location;

-- 5. Check how providers are stored in appointments
SELECT DISTINCT
    provider,
    provider_name,
    provider_id,
    COUNT(*) as appointment_count
FROM appointments
WHERE provider IS NOT NULL OR provider_name IS NOT NULL OR provider_id IS NOT NULL
GROUP BY provider, provider_name, provider_id
ORDER BY appointment_count DESC
LIMIT 20;

-- 6. Find appointments with Rachel as provider
SELECT 
    id,
    service_name,
    appointment_date,
    appointment_time,
    provider,
    provider_name,
    provider_id,
    meta->>'provider_id' as meta_provider_id,
    meta->>'staff_id' as meta_staff_id
FROM appointments
WHERE 
    LOWER(provider) LIKE '%rachel%' 
    OR LOWER(provider_name) LIKE '%rachel%'
    OR LOWER(COALESCE(meta->>'provider_name', '')) LIKE '%rachel%'
ORDER BY created_at DESC
LIMIT 10;

-- 7. Check if there's a mismatch between staff IDs and how they're stored in appointments
SELECT 
    s.id as staff_id,
    s.first_name,
    s.last_name,
    COUNT(a1.id) as appointments_by_provider_id,
    COUNT(a2.id) as appointments_by_name,
    COUNT(a3.id) as appointments_by_meta_provider_id
FROM staff_members s
LEFT JOIN appointments a1 ON a1.provider_id = s.id
LEFT JOIN appointments a2 ON a2.provider = CONCAT(s.first_name, ' ', s.last_name)
LEFT JOIN appointments a3 ON a3.meta->>'provider_id' = s.id::text
WHERE s.is_active = true
GROUP BY s.id, s.first_name, s.last_name
ORDER BY s.first_name, s.last_name;

-- 8. Check service assignments for staff
SELECT 
    id,
    first_name,
    last_name,
    role,
    service_assignments,
    jsonb_array_elements(
        CASE 
            WHEN jsonb_typeof(service_assignments) = 'array' 
            THEN service_assignments 
            ELSE '[]'::jsonb 
        END
    ) as assignment
FROM staff_members
WHERE service_assignments IS NOT NULL
AND is_active = true;

-- 9. Look for any data inconsistencies
-- Check if provider names in appointments match staff names
WITH appointment_providers AS (
    SELECT DISTINCT
        COALESCE(provider, provider_name) as provider_name
    FROM appointments
    WHERE provider IS NOT NULL OR provider_name IS NOT NULL
)
SELECT 
    ap.provider_name,
    CASE 
        WHEN sm.id IS NOT NULL THEN 'Found in staff_members'
        ELSE 'NOT FOUND in staff_members'
    END as status,
    sm.id,
    sm.is_active
FROM appointment_providers ap
LEFT JOIN staff_members sm 
    ON CONCAT(sm.first_name, ' ', sm.last_name) = ap.provider_name
ORDER BY status DESC, ap.provider_name;

-- 10. Get Rachel's exact record if she exists
SELECT * FROM staff_members
WHERE id IN (
    SELECT id FROM staff_members
    WHERE LOWER(first_name) = 'rachel' OR LOWER(last_name) = 'randall'
);