-- Debug queries to understand email history issues

-- 1. Check if patient_email_history table has any records
SELECT COUNT(*) as total_emails FROM patient_email_history;

-- 2. See the structure of the table
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'patient_email_history'
ORDER BY ordinal_position;

-- 3. Check recent emails for a specific patient
-- Replace the patient_id with the actual ID
SELECT 
    id,
    patient_id,
    patient_name,
    patient_email,
    email_subject,
    template_used,
    template_type,
    sent_at,
    sent_by
FROM patient_email_history
WHERE patient_id = '221ca795-d1f6-469c-a58e-7dfe69e9ec99'
ORDER BY sent_at DESC
LIMIT 10;

-- 4. Check if there are any peptide instruction emails
SELECT 
    id,
    patient_id,
    patient_name,
    patient_email,
    email_subject,
    template_type,
    sent_at
FROM patient_email_history
WHERE template_type = 'peptide_instructions'
   OR template_used LIKE '%Peptide%'
   OR email_subject LIKE '%Peptide%'
ORDER BY sent_at DESC
LIMIT 10;

-- 5. Check all emails for silvio
SELECT 
    id,
    patient_id,
    patient_name,
    patient_email,
    email_subject,
    template_used,
    sent_at
FROM patient_email_history
WHERE patient_email LIKE '%sjc543@gmail.com%'
   OR patient_name LIKE '%silvio%'
ORDER BY sent_at DESC;

-- 6. See the most recent 20 emails to understand the data
SELECT 
    id,
    patient_id,
    patient_name,
    patient_email,
    email_subject,
    template_used,
    sent_at,
    sent_by
FROM patient_email_history
ORDER BY sent_at DESC
LIMIT 20;