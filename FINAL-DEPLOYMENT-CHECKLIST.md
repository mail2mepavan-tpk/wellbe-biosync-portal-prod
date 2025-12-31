# Final Deployment Checklist - Master Patient DB

## 🚦 Pre-Launch Verification

### Environment Variables (Netlify)
```bash
# Required for both staging and production:
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...  # MARK AS SENSITIVE!
SUPABASE_ANON_KEY=eyJ...
STRIPE_SECRET_KEY=sk_...
STRIPE_WEBHOOK_SECRET=whsec_...
HEALTH_TOKEN=<generate-40-char-random>
STAGING_DOMAIN=https://staging.bewelllifestylecenters.com
NODE_ENV=production

# Optional:
SENDGRID_API_KEY=SG...
EMAIL_FROM=noreply@bewelllifestylecenters.com
```

### Database Setup
1. Run in Supabase SQL Editor:
   ```sql
   -- 1. Master Patient DB setup
   /sql/master-patient-db-complete-setup.sql
   
   -- 2. Health check functions
   /sql/health-check-functions.sql
   
   -- 3. Staff users (staging only)
   /sql/create-staff-users-migration.sql
   ```

2. Verify RLS is ON:
   ```sql
   SELECT tablename, rowsecurity 
   FROM pg_tables 
   WHERE schemaname = 'public' 
   AND tablename LIKE 'master_%';
   -- All should show 't' for rowsecurity
   ```

### Stripe Configuration
1. Add webhook endpoint in Stripe Dashboard:
   - URL: `https://your-domain/.netlify/functions/stripe-webhook-v2`
   - Events: 
     - `payment_intent.succeeded`
     - `payment_intent.payment_failed`
     - `payment_intent.canceled`
     - `checkout.session.completed`
2. Copy webhook signing secret to `STRIPE_WEBHOOK_SECRET`

## 🔍 2-Minute Verification

Run the quick verify script:
```bash
cd testing
./quick-verify.sh https://your-domain.com
```

Or manually:
```bash
# 1. Public health (for monitoring services)
curl -s https://YOUR_DOMAIN/.netlify/functions/health?public=1 | jq

# 2. Auth'd health (full details)
curl -sH "Authorization: Bearer $HEALTH_TOKEN" \
  https://YOUR_DOMAIN/.netlify/functions/health | jq

# 3. CORS check from browser console
fetch('https://YOUR_DOMAIN/.netlify/functions/patient-file-access', {
  method: 'OPTIONS',
  headers: { Origin: location.origin }
}).then(r => console.log('CORS:', r.status, [...r.headers]))
```

## 🔔 Monitoring Setup

### UptimeRobot / Better Stack
- Monitor URL: `https://your-domain/.netlify/functions/health?public=1`
- Expected response: HTTP 200
- Alert if: `status` !== `"healthy"`
- Check interval: 5 minutes

### GitHub Actions (Optional)
1. Set repository secrets:
   - `HEALTH_TOKEN`
   - `STAGING_URL`
   - `PROD_URL`
   - `SLACK_WEBHOOK` (optional)

2. The workflow will auto-run on:
   - Push to main branch
   - Manual trigger
   - Netlify deploy webhook

### Slack Alerts (Optional)
1. Create incoming webhook in Slack
2. Add URL to `SLACK_WEBHOOK` secret
3. Get notified on deploy success/failure

## 🚨 Common Issues & Fixes

### "Unauthorized" on health check
- Check `HEALTH_TOKEN` is set in Netlify
- Verify token matches what you're sending

### CORS errors on file access
- Add `STAGING_DOMAIN` env var
- Check origin header matches allowed list

### Clock drift warnings
- Usually container vs DB time
- Acceptable if < 60 seconds
- Critical if > 120 seconds (breaks Stripe signatures)

### Missing RLS policies
- Re-run the master DB setup SQL
- Check no tables were created outside migration

### Webhook signature failures
- Ensure `STRIPE_WEBHOOK_SECRET` starts with `whsec_`
- Verify using the correct endpoint secret (not API key)

## 📊 Post-Launch Monitoring

Watch these queries daily for first week:
```sql
-- Webhook errors
SELECT * FROM audit_log 
WHERE action = 'WEBHOOK_ERROR' 
AND at > NOW() - INTERVAL '24 hours';

-- Failed file access attempts
SELECT * FROM audit_log 
WHERE action = 'FILE_ACCESS' 
AND after_data->>'error' IS NOT NULL
AND at > NOW() - INTERVAL '24 hours';

-- Payment processing
SELECT 
  DATE(created_at) as day,
  COUNT(*) as payments,
  SUM(amount_cents)/100 as total_amount
FROM master_patient_payments
WHERE created_at > NOW() - INTERVAL '7 days'
GROUP BY DATE(created_at)
ORDER BY day DESC;

-- BioSync → Master linkage
SELECT COUNT(*) as unlinked 
FROM biosync_reports 
WHERE master_patient_id IS NULL;
```

## ✅ Launch Sign-Off

- [ ] All environment variables set
- [ ] Database migrations complete
- [ ] Health check returns "healthy"
- [ ] Stripe webhook configured
- [ ] Monitoring alerts configured
- [ ] Quick verify script passes
- [ ] Test payment processed successfully
- [ ] Test file upload and access works
- [ ] Team notified of go-live

---
**Remember**: The system returns 200 on webhook errors to prevent retries, so monitor the `WEBHOOK_ERROR` audit logs!