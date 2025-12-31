# BioSync Deployment Checklist

## 🚀 Deployment Steps

### 1. Set Environment Variables in Netlify
- [ ] Go to Netlify → Site settings → Environment variables
- [ ] Add `ANTHROPIC_API_KEY` = (your Claude API key)
- [ ] Add `SUPABASE_URL` = https://atkfcwdmmwayzyixlpum.supabase.co
- [ ] Add `SUPABASE_SERVICE_ROLE_KEY` = (service role key, NOT anon)
- [ ] Add `BIOSYNC_ASYNC` = true
- [ ] Remove `BIOSYNC_DIAGNOSTIC` if present
- [ ] Click "Save" and trigger redeploy

### 2. Smoke Tests (60 seconds)
- [ ] **Health Check**: Open `/.netlify/functions/health`
  - Verify: `"biosyncAsyncMode": "Enabled (true)"`
  - Verify: No missing environment variables listed
  
- [ ] **Form Submission Test**: Submit a BioSync form
  - Verify: Thank you page shows "Generating your personalized health insights..."
  - Verify: Polling starts and eventually shows "View Your Report" button
  
- [ ] **AI Generation Test**: Open report editor, click "Generate AI Analysis"
  - Success: Shows 10-section comprehensive report
  - Error 503: "AI service temporarily unavailable" (config issue)
  - Error 400: Missing report_id
  - Error 500: Check logs for details

### 3. Function Logs to Monitor
Check Netlify Functions → Logs for:

- **biosync-intake-handler**
  - Should return in < 2 seconds (async mode)
  - Look for: "Async mode enabled, kicking off background"
  
- **biosync-generate-report-background**
  - Has 15-minute window to complete
  - Look for: "Background report generation started"
  
- **biosync-generate-comprehensive-analysis**
  - Should log: `report_id: XXX, submission_id: YYY`
  - 503 = timeout/config (retry works)
  - 500 = unexpected (check correlation ID)

## 🔍 Quick Verification URLs

After deployment, test these:

```bash
# Health check (should show all systems go)
curl https://bewelllifestylecenters.com/.netlify/functions/health

# Test AI endpoint (should return 405 - method not allowed)
curl https://bewelllifestylecenters.com/.netlify/functions/biosync-generate-comprehensive-analysis

# Test with POST but no data (should return 400)
curl -X POST -H "Content-Type: application/json" -d '{}' \
  https://bewelllifestylecenters.com/.netlify/functions/biosync-generate-comprehensive-analysis
```

## ✅ Success Indicators

1. Form submissions complete in < 2 seconds
2. Reports generate in background within 30-60 seconds
3. AI analysis shows 10 comprehensive sections
4. No 504 Gateway Timeouts
5. Error messages are user-friendly JSON, not raw errors

## 🛠️ Optional Cleanup

- [ ] Remove `upgrade-insecure-requests` from CSP report-only header
- [ ] Verify only using `-background` suffix (not `-async`)
- [ ] Delete any test/diagnostic endpoints

## 📝 Notes

- All fixes from January 17, 2025 are deployed
- Using Claude 3 Haiku model for fast responses
- 15-second timeout prevents hanging
- Fire-and-forget pattern prevents 504s
- Comprehensive error handling throughout