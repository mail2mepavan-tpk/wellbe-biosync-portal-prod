# BioSync Async Processing Status

## Current State (2025-08-08)

The BioSync integration is **fully implemented and production-ready** with async processing capabilities to prevent 504 Gateway timeouts.

## Architecture Overview

1. **Form Submission** (`biosync-intake-handler.js`)
   - Accepts JSON-only submissions (rejects multipart)
   - Saves to database immediately
   - Checks `BIOSYNC_ASYNC` environment variable
   - If async enabled: fires background job and returns immediately
   - If async disabled: generates report synchronously (legacy mode)

2. **Background Processing** (`biosync-generate-report-background.js`)
   - 15-minute timeout (Netlify background function)
   - Fetches all data from database
   - Generates AI report with Claude
   - Updates database with results
   - Sends email notification
   - Idempotent - won't regenerate if already exists

3. **Polling UI** (`biosync-thank-you.html`)
   - Polls every 3 seconds for up to 90 seconds
   - Shows spinner → success → failure states
   - Provides regenerate button on failure
   - Graceful timeout handling

## Required Action

**Set `BIOSYNC_ASYNC=true` in Netlify Environment Variables**

This is the ONLY remaining task to enable async processing and prevent 504 timeouts.

## How to Enable Async Mode

1. Go to Netlify Dashboard
2. Navigate to Site Settings → Environment Variables
3. Add variable:
   - Key: `BIOSYNC_ASYNC`
   - Value: `true`
4. Deploy/redeploy the site

## Verification

After enabling async mode, you can verify it's working by:

1. Check the health endpoint:
   ```bash
   curl https://bewelllifestylecenters.com/.netlify/functions/health?public=1 | grep -i async
   ```
   Should show: `"biosyncAsyncMode": "Enabled (recommended)"`

2. Submit a test form and watch the logs for:
   - "Async mode: Triggering background report generation"
   - No 504 timeouts
   - Reports generating within 30-60 seconds

## Benefits of Async Mode

- **No more 504 timeouts** - Form submissions return immediately
- **Better user experience** - No hanging/frozen forms
- **Scalability** - Can handle multiple simultaneous submissions
- **Reliability** - Background function has 15-minute timeout vs 26 seconds
- **Idempotency** - Safe to retry failed generations

## Monitoring

Use the commands from `BIOSYNC-PRODUCTION-RUNBOOK.md` to monitor:
- Recent submissions and their status
- Stuck reports (pending > 5 minutes)
- Failed reports needing regeneration

## Rollback

If needed, set `BIOSYNC_ASYNC=false` to return to synchronous mode.