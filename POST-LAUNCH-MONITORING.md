# Post-Launch Monitoring Guide

## 🟢 First 60 Minutes - Critical Window

### T+5 minutes
```bash
# 1. Live payment test
stripe payment_intents create \
  --amount=100 \
  --currency=usd \
  --confirm \
  --payment-method=pm_card_visa \
  --metadata[test]="post-launch-verification"

# 2. Verify in DB (should appear within 30s)
SELECT * FROM master_patient_payments 
WHERE stripe_payment_intent_id LIKE 'pi_live%' 
ORDER BY created_at DESC LIMIT 1;

# 3. Check webhook processing
SELECT * FROM audit_log 
WHERE action = 'STRIPE_WEBHOOK' 
AND at > NOW() - INTERVAL '10 minutes';
```

### T+15 minutes
- [ ] Check Slack - no alerts
- [ ] Health check - all green
- [ ] CSP dashboard - violations appearing
- [ ] No user complaints

### T+30 minutes
```sql
-- Quick metrics check
SELECT 
  (SELECT COUNT(*) FROM audit_log WHERE at > NOW() - INTERVAL '30 minutes') as audit_entries,
  (SELECT COUNT(*) FROM master_patients WHERE created_at > NOW() - INTERVAL '30 minutes') as new_patients,
  (SELECT COUNT(*) FROM audit_log WHERE action = 'WEBHOOK_ERROR' AND at > NOW() - INTERVAL '30 minutes') as webhook_errors,
  (SELECT COUNT(*) FROM csp_reports WHERE created_at > NOW() - INTERVAL '30 minutes') as csp_violations;
```

### T+60 minutes
- [ ] All systems still green
- [ ] No rollback needed
- [ ] Team notified of success

---

## 📊 Key Metrics Dashboard

Run this query every few hours:
```sql
WITH recent_stats AS (
  SELECT 
    date_trunc('hour', at) as hour,
    action,
    COUNT(*) as count
  FROM audit_log
  WHERE at > NOW() - INTERVAL '24 hours'
  GROUP BY hour, action
)
SELECT 
  hour,
  SUM(CASE WHEN action = 'STRIPE_WEBHOOK' THEN count ELSE 0 END) as webhooks,
  SUM(CASE WHEN action = 'WEBHOOK_ERROR' THEN count ELSE 0 END) as webhook_errors,
  SUM(CASE WHEN action = 'FILE_UPLOAD' THEN count ELSE 0 END) as uploads,
  SUM(CASE WHEN action = 'FILE_ACCESS' THEN count ELSE 0 END) as downloads,
  SUM(CASE WHEN action = 'HEALTH_CHECK' THEN count ELSE 0 END) as health_checks
FROM recent_stats
GROUP BY hour
ORDER BY hour DESC;
```

---

## 🚨 What to Watch For

### Red Flags (Act Immediately)
- ❌ Health check turns red
- ❌ Stripe webhooks failing consistently
- ❌ RLS policies returning errors
- ❌ Storage signed URLs all 403ing
- ❌ Audit log showing "permission denied" spikes

### Yellow Flags (Monitor Closely)  
- ⚠️ CSP violations for critical resources
- ⚠️ Function latency > 5 seconds
- ⚠️ Unusual traffic patterns
- ⚠️ Memory/timeout errors in functions

### Green Flags (Good Signs)
- ✅ Payments flowing smoothly
- ✅ CSP violations decreasing
- ✅ Health checks consistent
- ✅ Error rate < 0.5%
- ✅ User feedback positive

---

## 📞 On-Call Response

If I see anything unusual in the first 60 minutes, here's what I'd check:

1. **Payment Issues**
   ```sql
   -- Recent payment attempts vs successes
   SELECT 
     status, 
     COUNT(*) as count,
     MAX(created_at) as latest
   FROM master_patient_payments
   WHERE created_at > NOW() - INTERVAL '1 hour'
   GROUP BY status;
   ```

2. **Auth Problems**
   ```sql
   -- Failed access attempts
   SELECT 
     actor,
     action,
     (after_data->>'error') as error,
     COUNT(*) as count
   FROM audit_log
   WHERE at > NOW() - INTERVAL '1 hour'
   AND after_data->>'error' IS NOT NULL
   GROUP BY actor, action, error
   ORDER BY count DESC;
   ```

3. **Performance Issues**
   ```bash
   # Check function logs in Netlify
   # Look for timeout or memory errors
   ```

---

## ✅ Success Criteria

After 48 hours, you've succeeded if:
- Zero production outages
- Payment success rate > 95%
- No security incidents
- CSP violations identified and fixable
- Team confidence high

---

## 🎯 Next Steps

### Day 2
- Review all CSP violations
- Plan fixes for legitimate resources
- Check backup succeeded

### Day 3  
- Switch CSP to enforce mode
- Rotate tokens (documented)
- Schedule team retrospective

### Week 1
- Full security audit
- Performance baseline
- User feedback review
- Plan phase 2 features

---

**You've got this! The system is battle-tested and ready. Trust your preparation.** 🚀