# 🚀 LAUNCH DAY STICKY NOTE

## 90-Second Final Checks

### 1. Health Status
```bash
# Public health check
curl -s https://bewelllifestylecenters.com/.netlify/functions/health?public=1 | jq '.status'
# Expected: "healthy"

# Private health (full details)
curl -sH "Authorization: Bearer $HEALTH_TOKEN" https://bewelllifestylecenters.com/.netlify/functions/health | jq
# All checks should be true
```

### 2. Security Headers
```bash
curl -I https://bewelllifestylecenters.com | grep -i "strict-transport\|content-security\|x-frame"
# Should show all headers from Cloudflare edge
```

### 3. Live Keys Verified
- [ ] Stripe: `sk_live_*` in production
- [ ] Webhook secret: From LIVE endpoint
- [ ] SendGrid: DKIM/DMARC passing

### 4. Storage Security
```bash
# Try with anon key (should fail)
curl -H "apikey: $SUPABASE_ANON_KEY" \
  https://your-project.supabase.co/storage/v1/object/patient-files
# Expected: 400/403 error
```

### 5. RLS Check
```bash
# Try to read patient data with anon key (should fail)
curl -H "apikey: $SUPABASE_ANON_KEY" \
  https://your-project.supabase.co/rest/v1/master_patients
# Expected: permission denied
```

### 6. Alert System
```bash
curl -H "Authorization: Bearer $ALERT_TOKEN" \
  https://bewelllifestylecenters.com/.netlify/functions/alert-monitor
# Expected: {"alerts_sent": 0}
```

### 7. Backup Fresh
- [ ] DB backup < 24 hours old
- [ ] Rollback documented in INCIDENT-PLAYBOOK.md

### 8. Rehearsal Complete
- [ ] 30-minute script ran successfully
- [ ] $1 live payment processed

---

## 🔴 GO LIVE

**Time**: _______________

---

## 👀 First 48 Hours Watch List

### Immediate (0-1 hour)
- [ ] Process $1 live payment - verify full flow
- [ ] Check Slack - no critical alerts
- [ ] Health endpoint - still green
- [ ] CSP dashboard - violations logged

### Every 4 hours
- [ ] Audit log - no WEBHOOK_ERROR spike
- [ ] Function latency - < 3s p95
- [ ] Error rate - < 1%
- [ ] CSP violations - trending down

### Daily
- [ ] Full system validation (5-min script)
- [ ] Review audit anomalies
- [ ] Check payment reconciliation
- [ ] Monitor user feedback

---

## 🚨 ROLLBACK TRIGGERS

### Payment Issues (5+ min)
1. Enable maintenance banner
2. Rollback functions in Netlify
3. Investigate webhook logs
4. Notify finance team

### Auth Outage (10+ min)
1. Fail closed (deny all)
2. Revert last deploy
3. Check Supabase status
4. Escalate to on-call

### Missing Headers/RLS
1. Check Cloudflare rules
2. Revert if needed
3. Test from multiple locations
4. Update incident log

---

## 📞 ESCALATION

**Issue**: _____________ **Time**: _______

1. **DevOps**: [Phone/Slack]
2. **Supabase**: support@supabase.io
3. **Netlify**: [Support URL]
4. **Stripe**: [Dashboard → Support]

---

## ✅ POST-LAUNCH

### After 48 hours stable
- [ ] Switch CSP to enforce mode
- [ ] Rotate security tokens
- [ ] Schedule retrospective
- [ ] Update documentation
- [ ] Celebrate! 🎉

---

**Remember**: You've tested everything. The system is solid. Trust the process.

**BREATHE. CLICK. MONITOR. WIN.**