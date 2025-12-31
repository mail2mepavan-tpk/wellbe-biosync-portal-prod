# Incident Response Playbook - Be Well Master Patient DB

## 🚨 Quick Reference - What to Check First

### System Status Check (< 1 minute)
```bash
# 1. Check overall health
curl -H "Authorization: Bearer $HEALTH_TOKEN" \
  https://bewelllifestylecenters.com/.netlify/functions/health | jq

# 2. Look for status != "healthy" or any false checks
```

### If Health Check Shows Issues:

#### 🔴 Status: "unhealthy"
**Database Connection Failed**
1. Check Supabase dashboard - is it up?
2. Verify `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in Netlify
3. Check Supabase status page: https://status.supabase.com

**Missing RLS Policies**
1. Re-run `/sql/master-patient-db-complete-setup.sql`
2. Check if someone created tables outside migration

#### 🟠 Status: "degraded"
**Clock Drift > 60s**
- Usually self-resolves
- If persists > 30min, contact Netlify support
- Temporary fix: Disable Stripe webhook signature verification (EMERGENCY ONLY)

**Stripe API Issues**
1. Check Stripe status: https://status.stripe.com
2. Verify `STRIPE_SECRET_KEY` is valid
3. Check if key was rotated without updating Netlify

**Storage Issues**
1. Check Supabase Storage dashboard
2. Verify bucket exists and is private
3. Check storage quota

## 📊 Common Issues & Solutions

### 1. Payments Not Recording
**Symptoms**: Stripe shows payment but not in database

**Check**:
```sql
-- Recent webhook errors
SELECT * FROM audit_log 
WHERE action = 'WEBHOOK_ERROR' 
ORDER BY at DESC LIMIT 10;

-- Payment intent IDs not in DB
SELECT * FROM audit_log
WHERE action = 'STRIPE_WEBHOOK'
AND after_data->>'event_type' = 'payment_intent.succeeded'
ORDER BY at DESC LIMIT 10;
```

**Fix**:
1. Verify webhook secret: Must start with `whsec_`
2. Check webhook URL in Stripe dashboard
3. Test with Stripe CLI: `stripe listen --forward-to...`
4. If idempotency issue: Check for duplicate `stripe_event_id`

### 2. File Access Denied
**Symptoms**: Users can't download files, getting 403 errors

**Check**:
```sql
-- Failed access attempts
SELECT 
  actor,
  (after_data->>'file_name') as file,
  (after_data->>'error') as error,
  at
FROM audit_log 
WHERE action = 'FILE_ACCESS'
AND after_data->>'error' IS NOT NULL
ORDER BY at DESC LIMIT 20;
```

**Fix**:
1. Verify user has correct role in JWT metadata
2. Check file visibility settings
3. For front desk: Verify location matches patient location
4. Check storage bucket RLS policies

### 3. BioSync Not Creating Master Patients
**Symptoms**: Form submitted but no master patient created

**Check**:
```sql
-- Unlinked BioSync reports
SELECT id, patient_email, created_at 
FROM biosync_reports 
WHERE master_patient_id IS NULL
ORDER BY created_at DESC;

-- Check trigger is enabled
SELECT tgenabled 
FROM pg_trigger 
WHERE tgname = 'biosync_link_master_biu';
```

**Fix**:
1. Manually link: Run `find_or_create_master_patient_v2()`
2. Check trigger is enabled (should be 'O')
3. Verify email format is valid

### 4. Health Check Intermittent Failures
**Symptoms**: Monitoring shows sporadic failures

**Check**:
- Time of failures (pattern?)
- Specific component failing
- Correlation with high traffic

**Fix**:
1. Increase function timeout in Netlify
2. Check Supabase connection pool limits
3. Add retry logic to health check
4. Consider caching health status for 30s

## 🔄 Rollback Procedures

### Code Rollback (< 2 minutes)
1. Go to Netlify dashboard
2. Deploys → Find last known good deploy
3. Click "Publish deploy"
4. Verify with health check

### Database Rollback (5-10 minutes)
1. Go to Supabase dashboard → Backups
2. Select point-in-time recovery
3. Choose timestamp before issue
4. **WARNING**: This affects ALL data after that point

### Emergency Bypass
If critical systems down:
1. Create static maintenance page
2. Update Netlify redirect: `/* /maintenance.html 302!`
3. Fix issue
4. Remove redirect

## 📞 Escalation Matrix

| Issue | First Response | Escalate After | Contact |
|-------|---------------|----------------|---------|
| Database down | DevOps on-call | 15 min | Supabase support |
| Payments failing | DevOps + Finance | 30 min | Stripe support |
| Health degraded | DevOps | 1 hour | Team lead |
| Data breach suspected | Security team | IMMEDIATE | Legal + CISO |
| Complete outage | All hands | IMMEDIATE | CTO + Netlify |

## 🛠️ Useful Commands

### Quick Diagnostics
```bash
# Full system check
./testing/quick-verify.sh https://bewelllifestylecenters.com

# Check specific patient
psql -c "SELECT * FROM master_patients WHERE email='patient@example.com'"

# Recent errors
psql -c "SELECT action, COUNT(*) FROM audit_log 
WHERE after_data->>'error' IS NOT NULL 
AND at > NOW() - INTERVAL '1 hour' 
GROUP BY action"
```

### Force Webhook Replay
```bash
# List recent events
stripe events list --limit 10

# Resend specific event
stripe events resend evt_xxxxx
```

### Emergency Contacts
```
Netlify Support: https://www.netlify.com/support/
Supabase Support: support@supabase.io
Stripe Support: https://support.stripe.com/
On-Call Phone: [YOUR-PHONE]
Slack Channel: #incidents
```

## 📝 Post-Incident Checklist

After resolving:
- [ ] Update status page
- [ ] Notify affected users
- [ ] Document in incident log
- [ ] Update this playbook if new issue type
- [ ] Schedule post-mortem (if severity > medium)
- [ ] Check for data inconsistencies
- [ ] Verify audit trail is complete

## 🔐 Security Incidents

If you suspect a security breach:
1. **DO NOT** delete evidence
2. Preserve audit logs
3. Contact security team IMMEDIATELY
4. Begin incident log with timeline
5. Check for unauthorized access:
```sql
SELECT DISTINCT actor, action, COUNT(*) 
FROM audit_log 
WHERE at > NOW() - INTERVAL '24 hours'
GROUP BY actor, action
ORDER BY COUNT(*) DESC;
```

---
**Remember**: Stay calm, follow the checklist, and document everything. The audit_log is your friend!