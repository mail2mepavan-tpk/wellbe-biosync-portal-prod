# BioSync Production Runbook & Validation Kit 🚀

## Quick Status Checks

### 1. Health Check
```bash
# Public health check (minimal info)
curl https://bewelllifestylecenters.com/.netlify/functions/health?public=1

# Should return:
# {
#   "status": "healthy",
#   "checks": { "database": true, "storage": true, ... },
#   "summary": "All systems operational"
# }
```

### 2. Check Async Mode Status
```bash
# Look for biosyncAsyncMode in the response
curl https://bewelllifestylecenters.com/.netlify/functions/health?public=1 | grep -i async
```

## Form Submission Testing

### 3. Submit Test Form (JSON)
```bash
curl -X POST https://bewelllifestylecenters.com/.netlify/functions/biosync-intake-handler \
  -H "Content-Type: application/json" \
  -d '{
    "first_name": "Test",
    "last_name": "Patient",
    "email": "test@example.com",
    "mobile_phone": "(248) 555-0100",
    "dob": "1990-01-01",
    "preferred_location": "birmingham",
    "services": ["Chiropractic", "Lab Analysis"],
    "primary_goals": "Increase energy and reduce stress",
    "timeline": "immediately",
    "motivation_scale": "8",
    "health_conditions": "None",
    "medications": "None",
    "supplements": "Vitamin D",
    "insurance_type": "self",
    "referral_source": "Website",
    "final_submit": true
  }'

# Should return instantly with:
# {
#   "success": true,
#   "submission_id": "biosync-1234567890-abc123",
#   "report_id": "uuid-here",
#   "redirect_url": "/biosync-thank-you.html?id=biosync-..."
# }
```

### 4. Check Report Status
```bash
# Replace with your submission_id from above
SUBMISSION_ID="biosync-1234567890-abc123"

curl "https://bewelllifestylecenters.com/.netlify/functions/biosync-patient-api?action=check-report&submission_id=$SUBMISSION_ID"

# Watch status progression:
# pending → generating → generated (or failed)
```

### 5. Poll Status Loop (watch it progress)
```bash
# Polls every 3 seconds until generated
SUBMISSION_ID="biosync-1234567890-abc123"

while true; do
  STATUS=$(curl -s "https://bewelllifestylecenters.com/.netlify/functions/biosync-patient-api?action=check-report&submission_id=$SUBMISSION_ID" | grep -o '"report_status":"[^"]*"' | cut -d'"' -f4)
  echo "$(date): Status = $STATUS"
  if [ "$STATUS" = "generated" ] || [ "$STATUS" = "failed" ]; then
    break
  fi
  sleep 3
done
```

## Report Regeneration

### 6. Trigger Regeneration
```bash
# If report failed or you want to regenerate
SUBMISSION_ID="biosync-1234567890-abc123"

curl -X POST https://bewelllifestylecenters.com/.netlify/functions/biosync-regenerate-report \
  -H "Content-Type: application/json" \
  -d "{\"submission_id\": \"$SUBMISSION_ID\"}"
```

## Database Queries (Supabase Dashboard)

### 7. Check Recent Submissions
```sql
-- Last 10 submissions with status
SELECT 
  submission_id,
  patient_name,
  patient_email,
  report_status,
  created_at,
  report_generated_at,
  report_error
FROM biosync_reports
ORDER BY created_at DESC
LIMIT 10;
```

### 8. Find Stuck Reports
```sql
-- Reports pending > 5 minutes
SELECT 
  submission_id,
  patient_name,
  report_status,
  created_at,
  EXTRACT(EPOCH FROM (NOW() - created_at))/60 as minutes_pending
FROM biosync_reports
WHERE report_status IN ('pending', 'generating')
  AND created_at < NOW() - INTERVAL '5 minutes'
ORDER BY created_at ASC;
```

### 9. Failed Reports Today
```sql
-- All failed reports in last 24h
SELECT 
  submission_id,
  patient_name,
  patient_email,
  report_error,
  created_at
FROM biosync_reports
WHERE report_status = 'failed'
  AND created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;
```

## Netlify Function Logs

### 10. Search Logs by Submission ID
```
# In Netlify dashboard → Functions → biosync-intake-handler
# Search for: "biosync-1234567890-abc123"

# Or in Functions → biosync-generate-report-background
# Search for: "report_id" or "submission_id"
```

## Common Issues & Fixes

### Issue: 504 Gateway Timeout
**Cause**: BIOSYNC_ASYNC not enabled
**Fix**: Set `BIOSYNC_ASYNC=true` in Netlify env vars

### Issue: Report Stuck on "Pending"
**Cause**: Background function didn't trigger
**Fix**: Click "Try Again" on thank you page or run regeneration curl

### Issue: "Missing required fields" error
**Cause**: Form missing first_name, email, or preferred_location
**Fix**: Ensure all required fields are in JSON payload

### Issue: Report shows "Unknown" for fields
**Cause**: Old multipart submission or field mapping issue
**Fix**: Ensure using JSON submission with correct field names

## Daily Health Check Script

Save as `biosync-health-check.sh`:
```bash
#!/bin/bash

echo "=== BioSync Daily Health Check ==="
echo "Date: $(date)"
echo ""

# 1. System health
echo "1. System Health:"
curl -s https://bewelllifestylecenters.com/.netlify/functions/health?public=1 | jq '.'
echo ""

# 2. Test submission
echo "2. Test Submission:"
RESPONSE=$(curl -s -X POST https://bewelllifestylecenters.com/.netlify/functions/biosync-intake-handler \
  -H "Content-Type: application/json" \
  -d '{
    "first_name": "HealthCheck",
    "last_name": "Test",
    "email": "healthcheck@test.com",
    "mobile_phone": "(555) 000-0000",
    "preferred_location": "birmingham",
    "services": ["Chiropractic"],
    "primary_goals": "System health check",
    "final_submit": true
  }')

SUBMISSION_ID=$(echo $RESPONSE | jq -r '.submission_id')
echo "Submission ID: $SUBMISSION_ID"
echo ""

# 3. Wait and check status
echo "3. Waiting 10 seconds for report generation..."
sleep 10

STATUS=$(curl -s "https://bewelllifestylecenters.com/.netlify/functions/biosync-patient-api?action=check-report&submission_id=$SUBMISSION_ID" | jq -r '.report_status')
echo "Report Status: $STATUS"
echo ""

echo "=== Health Check Complete ==="
```

## Production Checklist

- [ ] `BIOSYNC_ASYNC=true` set in Netlify
- [ ] `BIOSYNC_DIAGNOSTIC` removed/false
- [ ] All required env vars present (check health endpoint)
- [ ] Email notifications reaching ops inbox
- [ ] Background function showing in Netlify functions list
- [ ] Thank you page loading properly with spinner
- [ ] Report viewer accessible to staff

## Support Contacts

- **Netlify Functions**: Check logs at app.netlify.com
- **Supabase Dashboard**: supabase.com/dashboard
- **Email Issues**: Check EMAIL_USER and EMAIL_PASS env vars
- **Claude API**: Check ANTHROPIC_API_KEY and API status

---
Last Updated: 2025-08-08
Version: 1.0