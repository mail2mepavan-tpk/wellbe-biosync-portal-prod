-- Investigation queries for BioSync report issues
-- Run these queries in Supabase SQL Editor

-- 1. Check recent biosync_reports entries to see report status and content
SELECT 
    id,
    patient_name,
    patient_email,
    report_status,
    LENGTH(report_html) as html_length,
    report_html IS NOT NULL as has_html,
    created_at,
    report_generated_at,
    viewed_at,
    form_data->>'submission_id' as submission_id
FROM biosync_reports
ORDER BY created_at DESC
LIMIT 20;

-- 2. Find the "Poop Tester" entry specifically
SELECT 
    id,
    patient_name,
    patient_email,
    report_status,
    LENGTH(report_html) as html_length,
    report_html IS NOT NULL as has_html,
    created_at,
    report_generated_at,
    form_data
FROM biosync_reports
WHERE patient_name ILIKE '%poop%tester%' 
   OR patient_email ILIKE '%poop%'
   OR form_data::text ILIKE '%poop%tester%'
ORDER BY created_at DESC;

-- 3. Check for entries with blood work uploads
SELECT 
    id,
    patient_name,
    patient_email,
    report_status,
    created_at,
    -- Check various possible blood work fields in form_data
    form_data->>'blood_work' as blood_work,
    form_data->>'blood_work_link' as blood_work_link,
    form_data->>'blood_work_files' as blood_work_files,
    form_data->>'hasBloodWork' as has_blood_work,
    -- Check if form_data contains any blood work references
    form_data::text ILIKE '%blood%work%' as has_blood_work_ref
FROM biosync_reports
WHERE form_data::text ILIKE '%blood%work%'
   OR form_data->>'blood_work' IS NOT NULL
   OR form_data->>'blood_work_link' IS NOT NULL
   OR form_data->>'blood_work_files' IS NOT NULL
ORDER BY created_at DESC
LIMIT 10;

-- 4. Check reports with 'pending' status that should have been generated
SELECT 
    id,
    patient_name,
    created_at,
    report_status,
    report_generated_at,
    -- Calculate time since creation
    EXTRACT(EPOCH FROM (NOW() - created_at))/3600 as hours_since_creation
FROM biosync_reports
WHERE report_status = 'pending'
   OR report_html IS NULL
ORDER BY created_at DESC;

-- 5. Check if there are any reports with empty or invalid HTML
SELECT 
    id,
    patient_name,
    created_at,
    report_status,
    LENGTH(report_html) as html_length,
    CASE 
        WHEN report_html IS NULL THEN 'NULL'
        WHEN report_html = '' THEN 'EMPTY'
        WHEN LENGTH(report_html) < 100 THEN 'TOO_SHORT'
        ELSE 'OK'
    END as html_status
FROM biosync_reports
WHERE report_status = 'generated'
   AND (report_html IS NULL OR LENGTH(report_html) < 100)
ORDER BY created_at DESC;

-- 6. Summary statistics
SELECT 
    report_status,
    COUNT(*) as count,
    COUNT(CASE WHEN report_html IS NOT NULL THEN 1 END) as has_html_count,
    AVG(LENGTH(report_html)) as avg_html_length
FROM biosync_reports
GROUP BY report_status
ORDER BY count DESC;

-- 7. Check for any errors in form_data that might prevent report generation
SELECT 
    id,
    patient_name,
    created_at,
    report_status,
    -- Check for required fields
    form_data->>'first_name' IS NOT NULL as has_first_name,
    form_data->>'last_name' IS NOT NULL as has_last_name,
    form_data->>'email' IS NOT NULL as has_email,
    -- Count of form fields
    jsonb_object_keys(form_data) as form_fields
FROM biosync_reports
WHERE report_status = 'pending'
ORDER BY created_at DESC
LIMIT 5;