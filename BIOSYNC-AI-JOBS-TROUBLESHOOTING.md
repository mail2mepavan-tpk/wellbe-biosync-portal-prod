# BioSync AI Jobs Troubleshooting Guide

## Overview

The BioSync AI system processes lab reports asynchronously to generate clinical analyses. Jobs are tracked in the `biosync_ai_jobs` table with the following statuses:
- **queued**: Job created, waiting to be processed
- **running**: Job is actively being processed
- **done**: Job completed successfully
- **error**: Job failed with an error

## Known Issue: Stuck Jobs

Jobs can get stuck in "queued" status if the background worker fails to trigger properly. This typically happens when:
1. The Netlify function times out
2. The worker URL is incorrect
3. Environment variables are not properly configured
4. The background function fails to execute

## Diagnostic Tool

A comprehensive diagnostic tool has been created to monitor and manage BioSync AI jobs:

**URL**: `/test-biosync-ai-jobs.html`

### Features:
1. **Database Connection Test**: Verifies Supabase connection
2. **Job Status Summary**: Shows counts of jobs in each status
3. **Stuck Jobs Detection**: Identifies jobs queued for >5 minutes
4. **Recent Jobs View**: Shows all jobs from the last 24 hours
5. **Manual Job Retry**: Retry individual stuck jobs
6. **Bulk Processing**: Process all stuck jobs at once
7. **Environment Check**: Verify Netlify environment variables

## SQL Queries for Direct Database Access

### Check stuck jobs:
```sql
select id, report_id, status, error_detail, created_at, started_at, finished_at
from biosync_ai_jobs
where status = 'queued' 
  and created_at < (now() - interval '5 minutes')
order by created_at desc;
```

### Check specific report:
```sql
select id, report_id, status, error_detail, created_at, started_at, finished_at
from biosync_ai_jobs
where report_id = 'YOUR_REPORT_ID'
order by created_at desc
limit 5;
```

### View job processing times:
```sql
select 
  status,
  count(*) as job_count,
  avg(extract(epoch from (finished_at - started_at))) as avg_duration_seconds
from biosync_ai_jobs
where started_at is not null and finished_at is not null
group by status;
```

## Automated Solutions

### 1. Manual Job Processing Function
**Function**: `biosync-process-stuck-jobs`
- Finds and processes up to 10 stuck jobs
- Can be triggered via POST request
- Automatically retries stuck jobs

### 2. Scheduled Monitor (Every 5 minutes)
**Function**: `biosync-job-monitor-scheduled`
- Automatically checks for stuck jobs every 5 minutes
- Processes up to 5 stuck jobs per run
- Cleans up old error jobs (>30 days)

### 3. Direct Background Worker
**Function**: `biosync-ai-run-background`
- Can be called directly with a report_id or job_id
- Processes the job synchronously
- Updates job status in real-time

## Troubleshooting Steps

### If jobs are stuck:

1. **Check the diagnostic page**: `/test-biosync-ai-jobs.html`
2. **Click "Process Stuck Jobs (Server)"** to manually trigger processing
3. **Check environment variables** using the Environment Check button
4. **Monitor the job status** - it should change from "queued" to "running" to "done"

### If jobs keep getting stuck:

1. **Verify environment variables** are set in Netlify:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ANTHROPIC_API_KEY`
   - `URL` (should be your site URL)

2. **Check Netlify function logs** for errors:
   - `biosync-generate-comprehensive-analysis-async`
   - `biosync-ai-worker-background`
   - `biosync-ai-run-background`

3. **Verify the worker URL** in the async function matches your site

## Emergency Manual Processing

If automated solutions fail, you can manually process a job:

1. Find the stuck job ID and report ID from the diagnostic page
2. Use the "Run Background Worker" button with the report ID
3. Monitor the job status - it should complete within 30-60 seconds

## Prevention

To prevent jobs from getting stuck:

1. **Use the scheduled monitor**: Ensure `biosync-job-monitor-scheduled` is enabled
2. **Monitor job queue**: Regularly check the diagnostic page
3. **Set up alerts**: Monitor for jobs stuck >10 minutes
4. **Review logs**: Check Netlify function logs for recurring errors

## Contact

If jobs continue to get stuck despite these measures:
1. Check Netlify function timeout settings (should be at least 10 seconds)
2. Verify all environment variables are correctly set
3. Review the background worker logs for specific errors
4. Consider increasing the scheduled monitor frequency if needed