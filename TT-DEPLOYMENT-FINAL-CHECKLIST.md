# Total Transformation - Final Deployment Checklist

## ✅ All Updates Completed

### 1. Native Forms Created
- ✅ `/tt/intake.html` - Public intake form with Turnstile
- ✅ `/tt/follow-up.html` - Token-secured follow-up form with Turnstile

### 2. Security Implementations
- ✅ Cloudflare Turnstile on both forms (awaiting real site key)
- ✅ CORS locked to specific domains (www and non-www)
- ✅ Rate limiting (10 requests/hour/IP)
- ✅ Single-use tokens with week validation
- ✅ No-index on follow-up page
- ✅ No-cache headers for follow-up page

### 3. Handler Updates
- ✅ Dual-mode support (native/FormAssembly)
- ✅ Turnstile verification for native mode
- ✅ Token field name fallback (turnstile_token OR cf-turnstile-response)
- ✅ Week number validation

### 4. Staff Portal Updates
- ✅ Follow-up links point to `/tt/follow-up.html`
- ✅ Server-side email option added
- ✅ JWT authentication for all staff functions

### 5. Marketing Page Updates
- ✅ All CTAs on `/total-transformation.html` now point to `/tt/intake.html`
- ✅ Safety redirect added: `/tt/start` → `/tt/intake.html`

### 6. CSP Headers Updated
- ✅ Added `https://challenges.cloudflare.com` to:
  - script-src
  - frame-src
  - connect-src
- ✅ Updated in both netlify.toml and staff pages

## 🚀 Pre-Deployment Steps

### 1. Update Turnstile Site Key
Replace `YOUR_TURNSTILE_SITE_KEY` in these files:
- `/tt/intake.html` (line with data-sitekey)
- `/tt/follow-up.html` (line with data-sitekey)

### 2. Set Environment Variables in Netlify
```bash
TT_INPUT_MODE=native
TURNSTILE_SECRET=your-cloudflare-secret-key
ALLOWED_ORIGINS=https://bewelllifestylecenters.com,https://www.bewelllifestylecenters.com
SUPABASE_URL=your-supabase-url
SUPABASE_SERVICE_KEY=your-service-key  # Must be service key, not anon
ANTHROPIC_API_KEY=your-anthropic-key

# Optional for server-side email
EMAIL_USER=your-gmail@gmail.com
EMAIL_PASS=your-app-password
```

### 3. Verify Database Setup
All tables should exist with proper RLS:
- `master_patients`
- `tt_intakes`
- `tt_weekly_plans`
- `tt_weekly_followups`
- `tt_followup_tokens` (RLS enabled, no policies)
- `tt_audit_log`

## 🧪 10-Minute Production Test

### Test 1: Intake Flow
1. Navigate to `/total-transformation.html`
2. Click any CTA button → Should go to `/tt/intake.html`
3. Fill form with test data
4. Complete Turnstile challenge
5. Submit → Should see success message
6. Verify in database:
   - `master_patients`: New patient with `tt_enrollment_status='active'`
   - `tt_intakes`: New intake with `processing_status='completed'`
   - `tt_weekly_plans`: Week 1 plan generated

### Test 2: Follow-up Flow
1. Login to `/staff/secure-portal.html`
2. Go to "Total Transformation" tab
3. Find test patient → Click "Send Weekly Follow-up"
4. Copy follow-up link from modal
5. Open link in new tab
6. Complete follow-up form with Turnstile
7. Submit → Should see success message
8. Verify:
   - Token marked as used
   - Patient advanced to Week 2
   - Follow-up recorded in database

### Test 3: Security Checks
1. Try to reuse follow-up link → Should fail
2. Try to submit without Turnstile → Button should be disabled
3. Test redirect: `/tt/start` → Should redirect to `/tt/intake.html`

## 🔧 Rollback Plan
If issues arise:
1. Set `TT_INPUT_MODE=formassembly` to revert to HMAC validation
2. Update marketing page CTAs back to `/tt/start` if needed
3. All database structures remain unchanged

## ✨ Success Indicators
- ✅ Intake submissions creating patients and plans
- ✅ Follow-up submissions advancing weeks
- ✅ No 401/403 errors in function logs
- ✅ Turnstile challenges appearing and validating
- ✅ Email notifications working (if configured)

---

**Status**: READY FOR DEPLOYMENT
**Last Updated**: ${new Date().toISOString()}
**Next Step**: Update Turnstile site key and deploy!