-- Find Silvio Cozzetto's UUID from master_patients table
-- Client ID: BWCQSJM9CX

-- Query to find the UUID (id) for Silvio Cozzetto
SELECT 
    id as uuid,
    client_id,
    first_name,
    last_name,
    email,
    phone,
    created_at
FROM master_patients
WHERE client_id = 'BWCQSJM9CX';

-- Alternative query using name (in case client_id doesn't match)
SELECT 
    id as uuid,
    client_id,
    first_name,
    last_name,
    email,
    phone,
    created_at
FROM master_patients
WHERE LOWER(first_name) = 'silvio' 
AND LOWER(last_name) = 'cozzetto';

-- Query to find all patients named Silvio (in case there are variations)
SELECT 
    id as uuid,
    client_id,
    first_name,
    last_name,
    email,
    phone,
    created_at
FROM master_patients
WHERE LOWER(first_name) LIKE '%silvio%'
OR LOWER(last_name) LIKE '%cozzetto%'
ORDER BY created_at DESC;