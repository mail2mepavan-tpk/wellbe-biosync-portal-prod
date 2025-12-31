# BioSync Async AI Implementation Guide

## Overview
This implementation solves the 504 Gateway Timeout issues by using an asynchronous job queue system for processing PDF files with AI.

## Problem
- BioSync PDF processing with Claude AI takes 15-30 seconds
- Netlify functions timeout after 10 seconds (26 seconds max)
- Users were getting 504 Gateway Timeout errors
- Previous attempts with text extraction still timed out

## Solution Architecture

### 1. Job Queue System
```sql
-- New table: biosync_ai_jobs
CREATE TABLE biosync_ai_jobs (
  id UUID PRIMARY KEY,
  report_id UUID NOT NULL,
  status TEXT DEFAULT 'queued', -- queued | running | done | error
  documents_analyzed INTEGER DEFAULT 0,
  error_detail TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  started_at TIMESTAMPTZ,
  finished_at TIMESTAMPTZ
);
```

### 2. Three-Function Pattern

#### A. Start Function (`biosync-generate-comprehensive-analysis-async`)
- Receives report_id
- Creates job record in database
- Triggers background worker
- Returns immediately with job_id (< 1 second)
- Timeout: 10 seconds

#### B. Worker Function (`biosync-ai-worker-background`)
- Runs in background (fire-and-forget)
- Fetches PDF, extracts text, calls Claude
- Updates job status throughout
- Can run up to 26 seconds
- Timeout: 26 seconds, Memory: 1024MB

#### C. Status Function (`biosync-ai-status`)
- Checks job status by job_id or report_id
- Returns current status and any results
- Used by frontend for polling
- Timeout: 10 seconds

### 3. Frontend Integration

```javascript
// Start async AI generation
const { job_id } = await fetch('/.netlify/functions/biosync-generate-comprehensive-analysis-async', {
  method: 'POST',
  body: JSON.stringify({ report_id })
}).then(r => r.json());

// Poll for status
async function pollStatus(jobId) {
  for (let i = 0; i < 90; i++) { // 3 minutes max
    const { job, report } = await fetch('/.netlify/functions/biosync-ai-status', {
      method: 'POST',
      body: JSON.stringify({ job_id: jobId })
    }).then(r => r.json());
    
    if (job?.status === 'done') {
      // Success! Update UI with report.clinical_analysis
      break;
    }
    if (job?.status === 'error') {
      // Handle error
      break;
    }
    
    await new Promise(r => setTimeout(r, 2000)); // Wait 2 seconds
  }
}
```

## Implementation Steps

### 1. Database Setup
Run the migration script:
```bash
# In Supabase SQL Editor
/sql/create-biosync-ai-jobs-table.sql
```

### 2. Deploy Functions
The following functions are created:
- `/netlify/functions/biosync-generate-comprehensive-analysis-async.js`
- `/netlify/functions/biosync-ai-worker-background.js`
- `/netlify/functions/biosync-ai-status.js`

### 3. Update Frontend
Include the async handler:
```html
<script src="/js/biosync-ai-async.js"></script>
```

Replace sync calls with:
```javascript
// Old way (times out)
await generateAIReport(reportId);

// New way (async)
await BioSyncAI.startAsyncAIGeneration(reportId);
```

### 4. Configure Netlify
The `netlify.toml` is updated with:
```toml
[functions]
  node_bundler = "esbuild"
  
[functions."biosync-ai-worker-background"]
  timeout = 26
  memory = 1024
```

## Benefits

1. **No More Timeouts**: Frontend gets immediate response
2. **Better UX**: Real-time status updates during processing
3. **Reliability**: Jobs can retry if needed
4. **Scalability**: Can process multiple PDFs concurrently
5. **Audit Trail**: Complete job history in database

## Testing

Use the test page at `/test-biosync-async.html`:
1. Enter a valid BioSync report ID
2. Click "Start Async AI Analysis"
3. Watch real-time status updates
4. Compare with old sync method

## Migration Guide

### For Existing Code
1. Find all calls to `biosync-generate-comprehensive-analysis`
2. Replace with `biosync-generate-comprehensive-analysis-async`
3. Add polling logic using `biosync-ai-status`
4. Update UI to show processing status

### Example Migration
```javascript
// BEFORE
const response = await fetch('/.netlify/functions/biosync-generate-comprehensive-analysis', {
  method: 'POST',
  body: JSON.stringify({ report_id })
});
const { clinical_analysis } = await response.json();
displayReport(clinical_analysis);

// AFTER
const { job_id } = await fetch('/.netlify/functions/biosync-generate-comprehensive-analysis-async', {
  method: 'POST',
  body: JSON.stringify({ report_id })
}).then(r => r.json());

// Poll for completion
await pollForCompletion(job_id);
```

## Monitoring

Check job status in Supabase:
```sql
-- View all jobs
SELECT * FROM biosync_ai_jobs ORDER BY created_at DESC;

-- Check failed jobs
SELECT * FROM biosync_ai_jobs WHERE status = 'error';

-- Average processing time
SELECT AVG(EXTRACT(EPOCH FROM (finished_at - started_at))) as avg_seconds
FROM biosync_ai_jobs WHERE status = 'done';
```

## Troubleshooting

### Job Stuck in 'running'
- Worker may have crashed
- Check Netlify function logs
- Job will need manual cleanup

### Job Shows 'error'
- Check `error_detail` field
- Common issues:
  - PDF URL not accessible
  - PDF parsing failed
  - Claude API error
  - Invalid report ID

### Frontend Not Updating
- Ensure polling is implemented
- Check browser console for errors
- Verify job_id is being passed correctly

## Future Enhancements

1. **Webhook Support**: Notify frontend when job completes
2. **Batch Processing**: Handle multiple PDFs in one job
3. **Priority Queue**: Process urgent reports first
4. **Retry Logic**: Automatic retry for failed jobs
5. **Progress Updates**: Show % complete during processing

## Summary

This async implementation provides a robust solution for BioSync PDF processing that:
- Eliminates timeout errors
- Provides better user experience
- Scales to handle any PDF size
- Maintains system reliability

The key insight is separating the request (instant) from the processing (background), allowing the system to handle long-running AI operations without hitting gateway timeouts.