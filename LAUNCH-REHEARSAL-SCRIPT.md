# Launch Rehearsal Script - 30 Minutes

Execute this end-to-end test before go-live. Have two browser windows ready: one incognito for patient view, one logged in as staff.

## Prerequisites
- [ ] Staging environment with all env vars set
- [ ] Test Stripe account connected
- [ ] Staff user credentials ready
- [ ] $1 test credit card ready for live test

## Part 1: Staging Environment Test (15 min)

### Step 1: BioSync Submission (2 min)
**Browser**: Incognito window
**URL**: `https://staging.your-domain.com/biosync.html`

1. Click "Start Your BioSync Journey"
2. Fill form with test data:
   ```
   Name: Test Patient Rehearsal
   Email: test.rehearsal@example.com
   Phone: 555-0199
   DOB: 01/01/1990
   Location: Birmingham
   Chief Complaint: Testing launch rehearsal
   ```
3. Submit form
4. Note the confirmation page

**Verify in DB**:
```sql
-- Should return 1 row with master_patient_id populated
SELECT id, patient_email, master_patient_id, created_at 
FROM biosync_reports 
WHERE patient_email = 'test.rehearsal@example.com'
ORDER BY created_at DESC LIMIT 1;

-- Should return 1 row with all data
SELECT id, email, first_name, last_name, patient_type
FROM master_patients
WHERE email = 'test.rehearsal@example.com';

-- Should show BioSync service
SELECT * FROM master_patient_services
WHERE patient_id = (SELECT id FROM master_patients WHERE email = 'test.rehearsal@example.com');

-- Should show tags
SELECT * FROM master_patient_tags
WHERE patient_id = (SELECT id FROM master_patients WHERE email = 'test.rehearsal@example.com');
```

### Step 2: Payment Processing (3 min)
**Stripe Dashboard**: Test mode

1. Create payment intent:
   ```bash
   stripe payment_intents create \
     --amount=29700 \
     --currency=usd \
     --metadata[biosync_report_id]="<REPORT_ID_FROM_ABOVE>" \
     --metadata[patient_email]="test.rehearsal@example.com" \
     --metadata[service_name]="BioSync Consultation"
   ```

2. Confirm payment:
   ```bash
   stripe payment_intents confirm <PAYMENT_INTENT_ID> \
     --payment-method=pm_card_visa
   ```

**Verify webhook processed**:
```sql
-- Check payment recorded
SELECT * FROM master_patient_payments
WHERE patient_id = (SELECT id FROM master_patients WHERE email = 'test.rehearsal@example.com');

-- Check audit log
SELECT * FROM audit_log
WHERE action IN ('STRIPE_WEBHOOK', 'PAYMENT_RECEIVED')
AND after_data->>'patient_email' = 'test.rehearsal@example.com'
ORDER BY at DESC LIMIT 5;

-- Check payment tag updated
SELECT * FROM master_patient_tags
WHERE patient_id = (SELECT id FROM master_patients WHERE email = 'test.rehearsal@example.com')
AND tag_name LIKE 'Payment:%';
```

### Step 3: Staff Portal Review (3 min)
**Browser**: Staff logged in
**URL**: `https://staging.your-domain.com/staff/biosync-reports.html`

1. Find "Test Patient Rehearsal" in the list
2. Click "View Report"
3. Add practitioner note: "Launch rehearsal test - all systems working"
4. Save note

**Verify**:
```sql
-- Check notes saved
SELECT practitioner_notes, notes_updated_by, notes_updated_at
FROM biosync_reports
WHERE patient_email = 'test.rehearsal@example.com';

-- Check audit trail
SELECT * FROM biosync_notes_audit
WHERE report_id = (SELECT id FROM biosync_reports WHERE patient_email = 'test.rehearsal@example.com');
```

### Step 4: File Upload (3 min)
**Browser**: Staff portal
**Action**: Upload test PDF

1. On the BioSync report, click "Upload Files"
2. Select a test PDF (or create one)
3. Set type: "Lab Results"
4. Upload

**Verify**:
```sql
-- Check file record
SELECT * FROM master_patient_uploads
WHERE patient_id = (SELECT id FROM master_patients WHERE email = 'test.rehearsal@example.com');

-- Check storage path format
SELECT storage_path FROM master_patient_uploads
WHERE patient_id = (SELECT id FROM master_patients WHERE email = 'test.rehearsal@example.com');
-- Should be: patients/{uuid}/biosync/{uuid}/filename.pdf

-- Check audit log
SELECT * FROM audit_log
WHERE action = 'FILE_UPLOAD'
ORDER BY at DESC LIMIT 1;
```

### Step 5: Patient File Access (2 min)
**Test signed URL generation**:

```bash
curl -X POST https://staging.your-domain.com/.netlify/functions/patient-file-access \
  -H "Authorization: Bearer <STAFF_JWT>" \
  -H "Content-Type: application/json" \
  -d '{
    "fileId": "<FILE_ID_FROM_ABOVE>",
    "patientId": "<PATIENT_ID>",
    "isPatientAccess": false
  }'
```

**Verify**:
- Returns signed URL
- URL expires in correct TTL (3600s for staff)
- File downloads successfully
- Access logged in audit_log

### Step 6: Health & Monitoring (2 min)

1. **Health Check**:
   ```bash
   curl -H "Authorization: Bearer $HEALTH_TOKEN" \
     https://staging.your-domain.com/.netlify/functions/health
   ```
   - All checks should be true
   - Status should be "healthy"

2. **Alert Monitor**:
   ```bash
   curl -H "Authorization: Bearer $ALERT_TOKEN" \
     https://staging.your-domain.com/.netlify/functions/alert-monitor
   ```
   - Should return alerts_sent: 0

## Part 2: Production Live Test (10 min)

### Step 1: Real Payment ($1 test)
**Environment**: PRODUCTION with LIVE Stripe

1. Submit minimal BioSync form with your real email
2. Process $1 payment in Stripe:
   ```bash
   # Use LIVE keys
   stripe payment_intents create \
     --amount=100 \
     --currency=usd \
     --metadata[biosync_report_id]="<REAL_REPORT_ID>" \
     --metadata[patient_email]="<YOUR_EMAIL>" \
     --metadata[service_name]="BioSync Test"
   ```

3. **Critical Verifications**:
   ```sql
   -- Payment recorded
   SELECT * FROM master_patient_payments
   WHERE stripe_payment_intent_id = '<LIVE_PI_ID>';

   -- Webhook processed (no duplicates)
   SELECT COUNT(*) FROM audit_log
   WHERE action = 'STRIPE_WEBHOOK'
   AND after_data->>'stripe_event_id' = '<EVENT_ID>';
   -- Should be exactly 1

   -- Service updated
   SELECT status FROM master_patient_services
   WHERE patient_id = '<YOUR_PATIENT_ID>'
   AND service_name = 'BioSync Test';
   -- Should be 'active'
   ```

### Step 2: Headers & Security (3 min)

1. **Production headers**:
   ```bash
   curl -I https://bewelllifestylecenters.com | grep -i "strict\|content-security\|x-frame"
   ```

2. **CSP reporting works**:
   ```bash
   # Check dashboard shows violations (if any)
   https://bewelllifestylecenters.com/testing/csp-dashboard.html
   ```

3. **No exposed secrets**:
   ```bash
   curl -s https://bewelllifestylecenters.com | grep -i "service_role\|secret_key"
   # Should return nothing
   ```

## Part 3: Rollback Test (5 min)

### Practice these rollback scenarios:

1. **Code rollback**:
   - Go to Netlify → Deploys
   - Click previous deploy → Publish
   - Verify site reverts

2. **Database state check**:
   ```sql
   -- Record current counts
   SELECT 
     (SELECT COUNT(*) FROM master_patients) as patients,
     (SELECT COUNT(*) FROM master_patient_payments) as payments,
     (SELECT COUNT(*) FROM audit_log WHERE at > NOW() - INTERVAL '1 hour') as recent_audit;
   ```

3. **CSP rollback** (if needed):
   ```bash
   node scripts/csp-enforce-toggle.js report
   git commit -am "Emergency: CSP back to report-only"
   git push
   ```

## Expected Results Checklist

### Staging Test ✓
- [ ] BioSync → Master patient created with services/tags
- [ ] Payment → Webhook processed, payment recorded, tags updated
- [ ] File upload → Correct storage path, audit logged
- [ ] Signed URL → Works with proper TTL
- [ ] Health check → All green

### Production Test ✓
- [ ] Live payment → Processed once (no duplicates)
- [ ] Headers → All security headers present
- [ ] CSP → Report-only mode, violations logged
- [ ] No secrets exposed in frontend

### Team Sign-offs
- [ ] Technical Lead: _______________ ✓
- [ ] QA Tester: _______________ ✓
- [ ] Business Owner: _______________ ✓

## 🚨 If Something Fails

1. **Payment webhook fails**: Check `STRIPE_WEBHOOK_SECRET` matches live endpoint
2. **Files won't upload**: Verify storage bucket exists and is private
3. **Health check red**: Run individual checks to isolate issue
4. **CSP blocking resources**: Keep in report-only mode longer

---

**Time estimate**: 30 minutes for full rehearsal
**Go-live confidence after successful rehearsal**: 99.9% 🚀