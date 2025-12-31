-- 1. Check if recent submissions landed in biosync_reports
-- Replace the email with the one you just submitted
SELECT 
    id,
    submission_id,
    patient_email,
    patient_name,
    patient_phone,
    report_status,
    location,
    services,
    archived,
    created_at,
    form_data IS NOT NULL as has_form_data,
    report_html IS NOT NULL as has_report
FROM biosync_reports
WHERE patient_email ILIKE '%cozzetto@infinitymgtsys.com%'  -- Your test email
   OR patient_name ILIKE '%SilvioTEST%'
ORDER BY created_at DESC
LIMIT 20;

-- 2. Check if biosync_patients table is involved
SELECT 
    id,
    email,
    first_name,
    last_name,
    created_at
FROM biosync_patients
WHERE email ILIKE '%cozzetto@infinitymgtsys.com%'
ORDER BY created_at DESC
LIMIT 20;

-- 3. Check ALL recent submissions (last 24 hours)
SELECT 
    id,
    submission_id,
    patient_email,
    patient_name,
    report_status,
    created_at
FROM biosync_reports
WHERE created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;

-- 4. Check for case sensitivity issues
SELECT 
    COUNT(*) as total_reports,
    COUNT(DISTINCT patient_email) as unique_emails,
    COUNT(DISTINCT LOWER(patient_email)) as unique_emails_lowercase
FROM biosync_reports;

-- 5. Check what's actually in the services column
SELECT DISTINCT 
    services,
    COUNT(*) as count
FROM biosync_reports
GROUP BY services
ORDER BY count DESC;

-- 6. Debug the archived field
SELECT 
    archived,
    COUNT(*) as count
FROM biosync_reports
GROUP BY archived;