-- Check if the table exists and what jobs are in it
SELECT 
    'Table exists' as status,
    COUNT(*) as total_jobs,
    COUNT(CASE WHEN status = 'queued' THEN 1 END) as queued,
    COUNT(CASE WHEN status = 'running' THEN 1 END) as running,
    COUNT(CASE WHEN status = 'done' THEN 1 END) as done,
    COUNT(CASE WHEN status = 'error' THEN 1 END) as error
FROM biosync_ai_jobs;

-- View recent jobs
SELECT 
    id,
    report_id,
    status,
    documents_analyzed,
    error_detail,
    created_at,
    started_at,
    finished_at,
    EXTRACT(EPOCH FROM (finished_at - started_at)) as processing_seconds
FROM biosync_ai_jobs
ORDER BY created_at DESC
LIMIT 10;

-- Check for Amanda's report
SELECT 
    j.*,
    r.patient_name,
    r.submission_id
FROM biosync_ai_jobs j
JOIN biosync_reports r ON j.report_id = r.id
WHERE r.id = '1b19c0d1-785c-4c84-b92a-355f75fdddb3'
ORDER BY j.created_at DESC;