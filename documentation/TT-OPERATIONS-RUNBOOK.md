# Total Transformation Operations Runbook

## 🏗️ Native Forms Configuration

### Switching to Native Forms (No FormAssembly)

**Environment Variables**:
```bash
TT_INPUT_MODE=native        # Required to disable HMAC validation
ALLOWED_ORIGINS=https://bewelllifestylecenters.com
```

**Native Form URLs**:
- Intake: `/tt/intake.html` (public access)
- Follow-up: `/tt/follow-up.html?token=XXX&week=N&pid=PATIENT_ID&email=EMAIL`

**Security for Native Forms**:
- CORS locked to your domain
- Rate limiting by IP (10 requests/hour)
- Single-use tokens for follow-ups
- TODO: Add Turnstile/hCaptcha for bot protection
- TODO: Add CSRF tokens for additional security

**Testing Native Flow**:
1. Set `TT_INPUT_MODE=native` in Netlify
2. Submit test intake at `/tt/intake.html`
3. Check database for new records
4. Generate follow-up link from staff dashboard
5. Complete follow-up form with emailed link

## 🚨 Common Issues & Solutions

### Plan Fails Linting

**Symptoms**: Staff sees "Plan validation failed" error after intake submission

**Solutions**:
1. Check audit log for specific error:
   ```sql
   SELECT * FROM tt_audit_log 
   WHERE action = 'plan_generation_failed' 
   ORDER BY performed_at DESC LIMIT 5;
   ```

2. Common linting failures:
   - **Melatonin detected**: AI included banned substance
   - **Wrong dosing format**: "0.5mL (5mg)" instead of "5mg (0.5mL)"
   - **Missing in-office notice**: Services need exact text
   - **Wrong lab names**: Week 1 must use Access Medical Labs names

3. **Fix**: Regenerate plan with updated prompt emphasis

### Token Issues

**Patient can't submit follow-up**:
1. Check token validity:
   ```sql
   SELECT * FROM tt_followup_tokens 
   WHERE patient_id = 'PATIENT_UUID'
   ORDER BY created_at DESC;
   ```

2. Common issues:
   - Token expired (>72 hours)
   - Token already used
   - Wrong week number

3. **Fix**: Generate new token via staff dashboard

### HMAC Signature Failures (FormAssembly Mode)

**Symptoms**: 401 errors from FormAssembly webhooks

**Debug steps**:
1. Check `TT_INPUT_MODE` environment variable
   - If `native`: HMAC not required
   - If `formassembly` or unset: HMAC required
2. Verify secret matches in both systems
3. Use `/utilities/formassembly-hmac-signer.html` to test
4. Check for base64 encoding issues
5. Verify header name (X-FA-Signature)

## 🔐 Secret Rotation

### Rotating TT_WEBHOOK_SECRET (FormAssembly Mode Only)

1. Generate new secret:
   ```bash
   openssl rand -hex 32
   ```

2. Update Netlify environment variable

3. Update FormAssembly webhook configuration

4. Test with new secret before removing old

**Note**: Not needed when `TT_INPUT_MODE=native`

### Rotating TT_STAFF_SECRET

1. Generate new secret
2. Update Netlify environment variable
3. Update staff dashboard (if hardcoded)
4. Notify staff of change

## 🔄 Manual Operations

### Reissue Follow-up Token

```sql
-- Mark old token as used
UPDATE tt_followup_tokens 
SET used_at = NOW() 
WHERE patient_id = 'PATIENT_UUID' AND week_number = X;

-- Generate new via dashboard or manually
SELECT generate_followup_token('PATIENT_UUID', WEEK_NUMBER, 72);
```

### Manually Advance Patient Week

```sql
-- Use with caution
UPDATE master_patients 
SET tt_current_week = NEW_WEEK 
WHERE id = 'PATIENT_UUID';

-- Log the action
INSERT INTO tt_audit_log (patient_id, action, details, performed_by)
VALUES ('PATIENT_UUID', 'manual_week_advance', 
        '{"from": OLD_WEEK, "to": NEW_WEEK, "reason": "YOUR_REASON"}',
        'admin_username');
```

### Force Cleanup Run

```bash
# Trigger cleanup function manually
curl -X POST https://bewelllifestylecenters.com/.netlify/functions/tt-cleanup-scheduled \
  -H "X-Trigger-Key: YOUR_ADMIN_KEY"
```

## 📊 Monitoring Queries

### Daily Health Check
```sql
-- Active enrollments
SELECT COUNT(*) as active_patients,
       AVG(tt_current_week) as avg_week,
       COUNT(CASE WHEN tt_current_week = 12 THEN 1 END) as completed
FROM master_patients 
WHERE tt_enrollment_status = 'active';

-- Recent errors
SELECT action, COUNT(*) as count 
FROM tt_audit_log 
WHERE performed_at > NOW() - INTERVAL '24 hours'
  AND action LIKE '%error%' OR action LIKE '%failed%'
GROUP BY action;

-- Token usage
SELECT COUNT(*) as total_tokens,
       COUNT(used_at) as used_tokens,
       COUNT(CASE WHEN expires_at < NOW() THEN 1 END) as expired
FROM tt_followup_tokens
WHERE created_at > NOW() - INTERVAL '7 days';
```

### Weekly Metrics
```sql
-- Completion rates by week
SELECT week_number, 
       COUNT(*) as patients,
       AVG(adherence_percentage) as avg_adherence
FROM tt_weekly_followups
GROUP BY week_number
ORDER BY week_number;

-- Plan generation success rate
SELECT 
  DATE(performed_at) as date,
  COUNT(CASE WHEN action = 'plan_generation_failed' THEN 1 END) as failures,
  COUNT(CASE WHEN action = 'enrollment_completed' THEN 1 END) as successes
FROM tt_audit_log
WHERE performed_at > NOW() - INTERVAL '7 days'
GROUP BY DATE(performed_at);
```

## 🛠️ Troubleshooting

### "Patient already enrolled" Error

1. Check current status:
   ```sql
   SELECT tt_enrollment_status, tt_current_week, tt_program_id
   FROM master_patients 
   WHERE email = 'patient@email.com';
   ```

2. If re-enrollment needed:
   ```sql
   UPDATE master_patients 
   SET tt_enrollment_status = 'completed',
       tt_completion_date = NOW()
   WHERE id = 'PATIENT_UUID';
   ```

3. Patient can now re-enroll

### Missing Week Plans

```sql
-- Find gaps in weekly plans
SELECT mp.id, mp.email, mp.tt_current_week,
       COUNT(wp.id) as plan_count
FROM master_patients mp
LEFT JOIN tt_weekly_plans wp ON mp.id = wp.patient_id
WHERE mp.tt_enrollment_status = 'active'
GROUP BY mp.id, mp.email, mp.tt_current_week
HAVING COUNT(wp.id) < mp.tt_current_week;
```

### Rate Limit Issues

Check recent requests:
```sql
SELECT 
  (details->>'ip')::text as ip_address,
  COUNT(*) as request_count,
  MAX(performed_at) as last_request
FROM tt_audit_log
WHERE action = 'intake_attempt'
  AND performed_at > NOW() - INTERVAL '1 hour'
GROUP BY details->>'ip'
HAVING COUNT(*) >= 10
ORDER BY request_count DESC;
```

## 📞 Escalation

1. **Level 1**: Check audit logs and basic troubleshooting
2. **Level 2**: Database queries and manual fixes
3. **Level 3**: Function logs in Netlify dashboard
4. **Level 4**: Development team for code changes

## 🔄 Regular Maintenance

### Daily
- Monitor cleanup job success
- Check for failed plan generations
- Review error rates

### Weekly
- Review completion metrics
- Check token expiry rates
- Audit manual interventions

### Monthly
- Review and rotate secrets
- Clean old audit logs (>90 days)
- Performance optimization review

---

**Last Updated**: ${new Date().toISOString()}
**Contact**: admin@bewelllifestylecenters.com