-- Check Amanda's latest job
SELECT 
    j.id,
    j.status,
    j.created_at,
    r.id as report_id,
    r.patient_name,
    r.clinical_analysis IS NOT NULL as has_analysis
FROM biosync_ai_jobs j
JOIN biosync_reports r ON j.report_id = r.id
WHERE j.id = 'cc7663b1-e90a-4fa3-8481-68d120aa504f';

-- Check if there are uploaded files
SELECT 
    id,
    file_name,
    file_url,
    file_path,
    created_at
FROM biosync_uploaded_files
WHERE report_id = '1b19c0d1-785c-4c84-b92a-355f75fdddb3'
ORDER BY created_at DESC;

-- If you want to manually mark the job as error to clear it:
-- UPDATE biosync_ai_jobs 
-- SET status = 'error', 
--     error_detail = 'Manual cleanup - functions not deployed yet',
--     finished_at = NOW()
-- WHERE id = 'cc7663b1-e90a-4fa3-8481-68d120aa504f';