-- Debug query to check patient_email_history data
-- Run this in Supabase SQL editor to understand the data structure

-- 1. Check if the table has any data
SELECT COUNT(*) as total_emails FROM patient_email_history;

-- 2. Check a sample of recent emails
SELECT 
    id,
    patient_id,
    patient_email,
    email_subject,
    sent_at,
    sent_by,
    template_used
FROM patient_email_history
ORDER BY sent_at DESC
LIMIT 10;

-- 3. Check for emails with patient_id
SELECT COUNT(*) as emails_with_patient_id 
FROM patient_email_history 
WHERE patient_id IS NOT NULL;

-- 4. Check for emails without patient_id but with email
SELECT COUNT(*) as emails_without_patient_id 
FROM patient_email_history 
WHERE patient_id IS NULL AND patient_email IS NOT NULL;

-- 5. Test the query pattern used in the function
-- Replace these with actual values when testing
-- Example: Test with a specific patient
/*
SELECT * 
FROM patient_email_history
WHERE patient_id = 'YOUR_PATIENT_ID_HERE'
   OR patient_email ILIKE '%YOUR_PATIENT_EMAIL_HERE%'
ORDER BY sent_at DESC;
*/

-- 6. Check unique patient emails
SELECT 
    patient_email,
    COUNT(*) as email_count,
    MAX(sent_at) as last_sent
FROM patient_email_history
WHERE patient_email IS NOT NULL
GROUP BY patient_email
ORDER BY email_count DESC
LIMIT 20;

-- 7. Check if there are any data type issues
SELECT 
    pg_typeof(patient_id) as patient_id_type,
    pg_typeof(patient_email) as patient_email_type,
    pg_typeof(sent_at) as sent_at_type
FROM patient_email_history
LIMIT 1;