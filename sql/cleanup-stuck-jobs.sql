-- Clean up all stuck queued jobs for Amanda
UPDATE biosync_ai_jobs 
SET 
    status = 'error', 
    error_detail = 'Async worker not processing - use sync function instead',
    finished_at = NOW()
WHERE 
    report_id = '1b19c0d1-785c-4c84-b92a-355f75fdddb3' 
    AND status = 'queued';

-- Verify cleanup
SELECT 
    id,
    status,
    error_detail,
    created_at
FROM biosync_ai_jobs
WHERE report_id = '1b19c0d1-785c-4c84-b92a-355f75fdddb3'
ORDER BY created_at DESC;