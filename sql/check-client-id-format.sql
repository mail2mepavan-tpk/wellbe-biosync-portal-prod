-- Check the format of existing client IDs
SELECT 
    client_id,
    COUNT(*) as count
FROM master_patients
WHERE client_id IS NOT NULL
GROUP BY LENGTH(client_id)
ORDER BY count DESC
LIMIT 10;

-- Show some example client IDs
SELECT 
    client_id,
    created_at
FROM master_patients
WHERE client_id IS NOT NULL
ORDER BY created_at DESC
LIMIT 10;