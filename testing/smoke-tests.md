# Master Patient DB - Smoke Tests

Copy/paste these commands in order to verify everything works.

## 1. Database Verification

```sql
-- Check all tables exist
SELECT table_name, 
       CASE WHEN relrowsecurity THEN '✓ RLS ON' ELSE '✗ RLS OFF' END as rls_status
FROM information_schema.tables t
JOIN pg_class c ON c.relname = t.table_name
WHERE table_schema='public' 
AND table_name IN (
  'master_patients','master_patient_payments','audit_log',
  'master_patient_tt_progress','master_patient_services',
  'master_patient_notes','master_patient_uploads',
  'master_patient_communications','master_patient_tags'
) 
ORDER BY 1;

-- Verify no anon policies exist
SELECT schemaname, tablename, policyname, roles 
FROM pg_policies 
WHERE schemaname = 'public' 
AND tablename LIKE 'master_%'
AND 'anon' = ANY(roles);
-- Should return 0 rows

-- Check BioSync trigger
SELECT 
  tgname as trigger_name,
  proname as function_name,
  tgenabled as enabled
FROM pg_trigger t
JOIN pg_proc p ON p.oid = t.tgfoid
WHERE tgname = 'biosync_link_master_biu';

-- Verify storage bucket
SELECT id, name, public, created_at 
FROM storage.buckets 
WHERE id = 'patient-files';
```

## 2. Test BioSync → Master Integration

```sql
-- Insert test BioSync report
INSERT INTO biosync_reports (
  patient_name, patient_email, patient_phone,
  form_data, report_status, preferred_location
) VALUES (
  'Test Patient',
  'test.patient@example.com',
  '555-0123',
  '{"first_name":"Test","last_name":"Patient","dob":"1990-01-01","goals":["energy"]}'::jsonb,
  'generated',
  'Birmingham'
) RETURNING id, master_patient_id;

-- Verify master patient created
SELECT mp.id, mp.first_name, mp.last_name, mp.email, mp.patient_type
FROM master_patients mp
WHERE email = 'test.patient@example.com';

-- Check service auto-created
SELECT service_name, status, preferred_location 
FROM master_patient_services 
WHERE patient_id = (
  SELECT master_patient_id FROM biosync_reports 
  WHERE patient_email = 'test.patient@example.com'
);

-- Check tags added
SELECT tag_name, tag_category 
FROM master_patient_tags 
WHERE patient_id = (
  SELECT id FROM master_patients 
  WHERE email = 'test.patient@example.com'
) 
ORDER BY tag_name;
```

## 3. Test Payment Processing

```bash
# Create test payment intent (run in Stripe CLI or dashboard)
stripe payment_intents create \
  --amount=29700 \
  --currency=usd \
  --metadata[biosync_report_id]="<REPORT_ID_FROM_ABOVE>" \
  --metadata[patient_email]="test.patient@example.com" \
  --metadata[service_name]="BioSync Consultation"

# Confirm payment
stripe payment_intents confirm <PAYMENT_INTENT_ID> \
  --payment-method=pm_card_visa
```

Then verify in DB:
```sql
-- Check payment record
SELECT * FROM master_patient_payments 
WHERE patient_id = (
  SELECT id FROM master_patients 
  WHERE email = 'test.patient@example.com'
);

-- Check payment tag updated
SELECT tag_name FROM master_patient_tags 
WHERE patient_id = (
  SELECT id FROM master_patients 
  WHERE email = 'test.patient@example.com'
) 
AND tag_name LIKE 'Payment:%';
```

## 4. Test File Upload & Access

```javascript
// Test file upload (run in browser console on staff portal)
const testUpload = async () => {
  const formData = new FormData();
  const blob = new Blob(['Test PDF content'], { type: 'application/pdf' });
  formData.append('file', blob, 'test-results.pdf');
  formData.append('reportId', '<BIOSYNC_REPORT_ID>');
  formData.append('patientId', 'test.patient@example.com');
  formData.append('fileType', 'lab_results');
  formData.append('uploadedBy', 'Test Staff');

  const response = await fetch('/.netlify/functions/biosync-upload-file', {
    method: 'POST',
    body: formData
  });
  
  console.log(await response.json());
};

testUpload();
```

Verify in DB:
```sql
-- Check file record
SELECT * FROM master_patient_uploads 
WHERE patient_id = (
  SELECT id FROM master_patients 
  WHERE email = 'test.patient@example.com'
);

-- Check audit log
SELECT * FROM audit_log 
WHERE action = 'FILE_UPLOAD' 
ORDER BY at DESC LIMIT 1;
```

## 5. Test Role-Based Access

```sql
-- Set up test users with roles
-- (Run these as queries to simulate different user access)

-- Test as Admin (should see all)
SET LOCAL request.jwt.claims = '{"role":"admin","email":"admin@bewell.com"}';
SELECT COUNT(*) FROM master_patients; -- Should work

-- Test as Front Desk Birmingham (should see Birmingham only)
SET LOCAL request.jwt.claims = '{"role":"front_desk","location":"Birmingham","email":"frontdesk@bewell.com"}';
SELECT COUNT(*) FROM master_patients WHERE first_visit_location = 'Birmingham'; -- Should work
SELECT COUNT(*) FROM master_patients WHERE first_visit_location = 'Berkley'; -- Should return 0

-- Test private notes access
SET LOCAL request.jwt.claims = '{"role":"front_desk","email":"frontdesk@bewell.com"}';
SELECT * FROM master_patient_notes WHERE is_private = true; -- Should return 0

SET LOCAL request.jwt.claims = '{"role":"admin","email":"admin@bewell.com"}';
SELECT * FROM master_patient_notes WHERE is_private = true; -- Should work
```

## 6. Test Audit Trail

```sql
-- Check recent audit entries
SELECT 
  at,
  actor,
  action,
  table_name,
  jsonb_pretty(after_data) as changes
FROM audit_log 
ORDER BY at DESC 
LIMIT 10;

-- Verify specific actions logged
SELECT DISTINCT action, COUNT(*) 
FROM audit_log 
GROUP BY action 
ORDER BY action;
```

## 7. Test Webhook Idempotency

```bash
# Send same webhook twice
curl -X POST https://your-domain/.netlify/functions/stripe-webhook-v2 \
  -H "stripe-signature: <SIGNATURE>" \
  -d @webhook-payload.json

# Second call should return "Event already processed"
```

## 8. Quick Health Check

```sql
-- Summary dashboard
SELECT 
  'Master Patients' as metric, COUNT(*) as count FROM master_patients
UNION ALL
SELECT 'BioSync Reports', COUNT(*) FROM biosync_reports WHERE master_patient_id IS NOT NULL
UNION ALL
SELECT 'Services', COUNT(*) FROM master_patient_services
UNION ALL
SELECT 'Payments', COUNT(*) FROM master_patient_payments
UNION ALL
SELECT 'Files', COUNT(*) FROM master_patient_uploads
UNION ALL
SELECT 'Audit Entries Today', COUNT(*) FROM audit_log WHERE at::date = CURRENT_DATE;
```

## Expected Results

✅ All tables have RLS enabled  
✅ No anon policies exist  
✅ BioSync creates Master patient with tags  
✅ Payments update tags and services  
✅ Files upload with audit trail  
✅ Front desk sees only their location  
✅ Private notes hidden from non-admin  
✅ All actions logged in audit  

## Cleanup Test Data

```sql
-- Remove test patient and cascade
DELETE FROM master_patients WHERE email = 'test.patient@example.com';
-- This cascades to all related tables
```