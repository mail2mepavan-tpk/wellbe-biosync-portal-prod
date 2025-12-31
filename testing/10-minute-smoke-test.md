# 10-Minute Smoke Test Protocol

Copy/paste these commands to validate the entire Master Patient DB system end-to-end.

## 1. Stripe Webhook Test (Test Mode)

```bash
# Log in once
stripe login

# Listen and forward to your STAGING URL
stripe listen --forward-to https://<staging-domain>/.netlify/functions/stripe-webhook-v2 \
  --events payment_intent.succeeded,payment_intent.payment_failed,payment_intent.canceled,checkout.session.completed

# Copy the signing secret it prints, set STRIPE_WEBHOOK_SECRET in Netlify env, redeploy if needed

# Trigger a successful payment
stripe trigger payment_intent.succeeded

# (optional) Trigger Checkout completion
stripe trigger checkout.session.completed
```

Verify in DB:
```sql
-- Latest payment record updated
SELECT status, amount_cents, stripe_payment_intent_id, created_at
FROM master_patient_payments
ORDER BY created_at DESC LIMIT 5;

-- Webhook idempotency recorded
SELECT action, (after_data->>'stripe_event_id') AS event_id, at
FROM audit_log
WHERE action='STRIPE_WEBHOOK'
ORDER BY at DESC LIMIT 5;
```

## 2. File Access Test (Signed URL + CORS)

First, upload any PDF via staff UI or test page, then:

```bash
# Replace with a real file_id from master_patient_uploads
curl -X POST https://<staging-domain>/.netlify/functions/patient-file-access \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <staff_jwt>" \
  -d '{"fileId":"<file_id>","patientId":"<patient_id>","isPatientAccess":false}'
```

Expected response:
```json
{
  "success": true,
  "url": "https://...",
  "file": {
    "name": "test-results.pdf",
    "type": "lab_results",
    "size": 245632,
    "uploaded_at": "2025-01-17T..."
  },
  "expires_in": 3600
}
```

DB check:
```sql
SELECT action, table_name, actor, at
FROM audit_log
WHERE action = 'FILE_ACCESS'
ORDER BY at DESC LIMIT 10;
```

## 3. BioSync → Master Linkage Test

Submit a BioSync form in staging, then:

```sql
-- Link present
SELECT br.id AS report_id, br.master_patient_id, mp.id, mp.email
FROM biosync_reports br
JOIN master_patients mp ON mp.id = br.master_patient_id
ORDER BY br.created_at DESC LIMIT 1;

-- Service auto-created
SELECT service_name, status, first_inquiry_date
FROM master_patient_services
WHERE patient_id = (
  SELECT master_patient_id 
  FROM biosync_reports 
  ORDER BY created_at DESC LIMIT 1
);

-- Tags auto-added
SELECT tag_name, tag_category
FROM master_patient_tags
WHERE patient_id = (
  SELECT master_patient_id 
  FROM biosync_reports 
  ORDER BY created_at DESC LIMIT 1
);
```

## 4. Role/RLS Spot Check

```sql
-- Test as admin (should see all patients)
SET LOCAL request.jwt.claims = '{"role":"admin","email":"admin@bewell.com"}';
SELECT COUNT(*) as total_patients FROM master_patients;

-- Test as front desk Birmingham (should see only Birmingham patients)
SET LOCAL request.jwt.claims = '{"role":"front_desk","location":"Birmingham","email":"frontdesk.birmingham@bewell.com"}';
SELECT COUNT(*) as birmingham_patients FROM master_patients WHERE first_visit_location = 'Birmingham';

-- Test private notes access
-- Front desk cannot see private notes
SET LOCAL request.jwt.claims = '{"role":"front_desk","email":"frontdesk@bewell.com"}';
SELECT COUNT(*) FROM master_patient_notes WHERE is_private = true; -- Expect 0

-- Admin can see private notes
SET LOCAL request.jwt.claims = '{"role":"admin","email":"admin@bewell.com"}';
SELECT COUNT(*) FROM master_patient_notes WHERE is_private = true; -- Expect > 0

-- Reset
RESET request.jwt.claims;
```

## 5. Health Check Endpoint

```bash
# Check system health
curl https://<staging-domain>/.netlify/functions/health
```

Expected response:
```json
{
  "status": "healthy",
  "checks": {
    "database": true,
    "storage": true,
    "stripe": true,
    "webhookSecret": true,
    "rls": true,
    "envVars": true
  },
  "details": {
    "database": "Connected and responsive",
    "storage": "Bucket configured and private",
    "stripe": "API key valid and connected",
    "webhookSecret": "Webhook secret format valid",
    "rls": "Row Level Security active",
    "envVars": "All required environment variables present",
    "recentActivity": "42 audit entries in last 24h"
  },
  "timestamp": "2025-01-17T...",
  "environment": "production"
}
```

Or use the visual dashboard:
- Open `/testing/health-check-dashboard.html` in browser
- Click "Check Health Status"
- All checks should show green

## 6. Idempotency Test

```bash
# Send the same webhook twice
# First, capture a real webhook payload from Stripe dashboard
# Then send it twice:

curl -X POST https://<staging-domain>/.netlify/functions/stripe-webhook-v2 \
  -H "stripe-signature: <signature>" \
  -d @webhook-payload.json

# Second call should return "Event already processed"
curl -X POST https://<staging-domain>/.netlify/functions/stripe-webhook-v2 \
  -H "stripe-signature: <signature>" \
  -d @webhook-payload.json
```

## 7. Quick Audit Summary

```sql
-- See all recent activity
SELECT 
  at::date as date,
  action,
  COUNT(*) as count
FROM audit_log
WHERE at > NOW() - INTERVAL '24 hours'
GROUP BY at::date, action
ORDER BY date DESC, count DESC;

-- Check for any errors
SELECT 
  actor,
  action,
  table_name,
  after_data->>'error' as error,
  at
FROM audit_log
WHERE after_data->>'error' IS NOT NULL
ORDER BY at DESC
LIMIT 10;
```

## Expected Results

✅ Stripe webhooks process and update payment records  
✅ Idempotency prevents duplicate processing  
✅ File access generates signed URLs with audit trail  
✅ BioSync submissions create Master patients with services/tags  
✅ Front desk sees only their location  
✅ Private notes hidden from non-admin  
✅ Health check shows all systems green  

## Quick CORS Fix

If you get CORS errors during testing, add your staging domain:

```javascript
// In patient-file-access.js
const headers = {
    'Access-Control-Allow-Origin': process.env.NODE_ENV === 'production' 
        ? 'https://bewelllifestylecenters.com' 
        : '*',  // Or add your staging domain explicitly
    // ...
};
```

## Troubleshooting

1. **Webhook signature fails**: Make sure STRIPE_WEBHOOK_SECRET matches what `stripe listen` prints
2. **File access 403**: Check JWT has correct role claim in user metadata
3. **RLS blocking queries**: Verify user metadata includes role and location (for front desk)
4. **Health check fails**: Check each failed component's error message in the details

---
**Time estimate: 10 minutes if everything is configured correctly**