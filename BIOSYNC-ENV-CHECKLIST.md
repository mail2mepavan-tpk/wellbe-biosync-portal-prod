# BioSync Environment Variables Checklist

## Required Environment Variables for Netlify Production

### ✅ MUST SET IN NETLIFY DASHBOARD

1. **ANTHROPIC_API_KEY**
   - Required for: AI report generation
   - Get from: https://console.anthropic.com/settings/keys
   - Used by: biosync-generate-comprehensive-analysis.js, biosync-ai-clinical-analysis.js

2. **SUPABASE_URL**
   - Required for: Database access
   - Example: `https://atkfcwdmmwayzyixlpum.supabase.co`
   - Used by: All BioSync functions

3. **SUPABASE_SERVICE_ROLE_KEY** ⚠️ NOT ANON KEY
   - Required for: Database writes with RLS bypass
   - Get from: Supabase Dashboard > Settings > API > service_role key
   - CRITICAL: Use SERVICE ROLE key, not anon key

4. **BIOSYNC_ASYNC=true**
   - Required for: Preventing 504 timeouts on form submission
   - Purpose: Enables fire-and-forget background processing
   - Used by: biosync-intake-handler.js

### ❌ REMOVE IF PRESENT

- **BIOSYNC_DIAGNOSTIC** - Remove this, it was for testing only

## Quick Verification Commands

After setting environment variables, test with:

```bash
# Test wrong method (should return 405)
curl -i https://bewelllifestylecenters.com/.netlify/functions/biosync-generate-comprehensive-analysis

# Test missing report_id (should return 400)
curl -i -X POST \
  -H "Content-Type: application/json" \
  -d '{}' \
  https://bewelllifestylecenters.com/.netlify/functions/biosync-generate-comprehensive-analysis

# Test with real report_id (should return 200 with analysis)
curl -i -X POST \
  -H "Content-Type: application/json" \
  -d '{"report_id":"YOUR-ACTUAL-REPORT-ID-HERE"}' \
  https://bewelllifestylecenters.com/.netlify/functions/biosync-generate-comprehensive-analysis
```

## Expected Responses

- **405**: Method Not Allowed (GET instead of POST)
- **400**: Bad Request (missing report_id)
- **503**: Service Unavailable (missing API key or timeout)
- **500**: Internal Server Error (other errors)
- **200**: Success with `{ "success": true, "clinical_analysis": "<html>..." }`

## Notes

- The 503 errors are user-friendly and indicate configuration issues
- The AI has a 15-second timeout to prevent hanging
- All errors return proper JSON with Content-Type headers
- The comprehensive analysis generates 10 specific sections for clinical use