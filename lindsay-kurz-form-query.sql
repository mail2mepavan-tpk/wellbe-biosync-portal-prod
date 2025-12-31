-- Query to find Lindsay Kurz's massage therapy form submission
-- This will show the exact JSON structure of her form_data field

-- Method 1: Search by patient name field
SELECT 
    id,
    form_type,
    patient_name,
    created_at,
    jsonb_pretty(form_data) as formatted_form_data,
    form_data
FROM patient_forms 
WHERE form_type = 'massage-intake'
AND (
    patient_name ILIKE '%Lindsay%Kurz%' 
    OR patient_name ILIKE '%Kurz%Lindsay%'
    OR form_data->>'patient_name' ILIKE '%Lindsay%Kurz%'
    OR form_data->>'patient_name' ILIKE '%Kurz%Lindsay%'
    OR form_data->>'full_name' ILIKE '%Lindsay%Kurz%'
    OR form_data->>'full_name' ILIKE '%Kurz%Lindsay%'
    OR (form_data->>'first_name' ILIKE '%Lindsay%' AND form_data->>'last_name' ILIKE '%Kurz%')
)
ORDER BY created_at DESC
LIMIT 5;

-- Method 2: Show all recent massage intake forms to manually find Lindsay's
SELECT 
    id,
    form_type,
    patient_name,
    created_at,
    form_data->>'first_name' as first_name,
    form_data->>'last_name' as last_name,
    form_data->>'email' as email,
    form_data->>'phone' as phone
FROM patient_forms 
WHERE form_type = 'massage-intake'
AND created_at > NOW() - INTERVAL '30 days'
ORDER BY created_at DESC;

-- Method 3: Get the field structure from any massage intake form
SELECT 
    id,
    patient_name,
    jsonb_object_keys(form_data) as field_name
FROM patient_forms 
WHERE form_type = 'massage-intake'
AND form_data IS NOT NULL
LIMIT 1;

-- Method 4: Show detailed field mapping for debugging
WITH form_fields AS (
    SELECT 
        id,
        patient_name,
        created_at,
        jsonb_each_text(form_data) as field_data
    FROM patient_forms 
    WHERE form_type = 'massage-intake'
    AND (
        patient_name ILIKE '%Lindsay%' 
        OR patient_name ILIKE '%Kurz%'
        OR form_data::text ILIKE '%Lindsay%'
        OR form_data::text ILIKE '%Kurz%'
    )
    ORDER BY created_at DESC
    LIMIT 1
)
SELECT 
    id,
    patient_name,
    created_at,
    (field_data).key as field_name,
    (field_data).value as field_value
FROM form_fields
ORDER BY (field_data).key;