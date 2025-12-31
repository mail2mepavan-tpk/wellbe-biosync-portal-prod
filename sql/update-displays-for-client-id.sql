-- Update displays to show client_id
-- This script documents the changes needed in the UI to display the new client IDs

-- Files to update:
-- 1. /staff/master-patient-database.html
--    - Add client_id to table display (line 650)
--    - Add client_id to modal view (line 700)
--    - Add client_id to search filter (line 619)

-- 2. /staff/tt-reports.html
--    - Display client_id in patient cards
--    - Add to patient info section

-- 3. /staff/biosync-reports-v2.html
--    - Display client_id in report cards
--    - Add to patient lookup

-- 4. /staff/front-desk-dashboard.html
--    - Show client_id in check-in list
--    - Add to patient info popup

-- Example query to get patients with both IDs:
SELECT 
    client_id,
    patient_id,
    first_name || ' ' || last_name as full_name,
    email,
    phone,
    patient_type,
    first_visit_location
FROM master_patients
WHERE client_id IS NOT NULL
ORDER BY created_at DESC
LIMIT 10;