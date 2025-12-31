# 🚦 Green Light Checklist - Final Validation

Run this checklist immediately before go-live. All items must be ✅ to proceed.

## 🔍 5-Minute Validation Script

```bash
cd testing
./5-minute-validation.sh https://your-production-domain.com
```

Expected output: **ALL CHECKS PASSED (5/5)**

## ✅ Individual Checks

### 1. Health Endpoints
- [ ] **Public Health**: `curl -s https://domain/.netlify/functions/health?public=1 | jq '.status'` → `"healthy"`
- [ ] **Private Health**: `curl -sH "Authorization: Bearer $HEALTH_TOKEN" https://domain/.netlify/functions/health | jq '.status'` → `"healthy"`
- [ ] **All components green**: No `false` values in checks object

### 2. Alert Monitor
- [ ] **Accessible**: Returns 200 with valid auth token
- [ ] **Slack configured**: `SLACK_WEBHOOK` set in Netlify
- [ ] **No current alerts**: `alerts_sent: 0`

### 3. Webhook Path
- [ ] **Endpoint reachable**: Returns 400 for missing signature
- [ ] **Idempotency working**: Duplicate events return "Event already processed"
- [ ] **Errors logged**: `WEBHOOK_ERROR` entries appear in audit_log

### 4. RLS Coverage
```sql
-- Run in Supabase SQL Editor
SELECT COUNT(*) as issues FROM verify_rls_coverage() WHERE issue != 'OK';
```
- [ ] **Result**: 0 issues

### 5. Security
- [ ] **No exposed secrets**: Frontend doesn't contain SERVICE_ROLE_KEY
- [ ] **CORS configured**: Returns proper headers for your domains
- [ ] **TLS 1.2+**: SSL Labs test shows A or A+ rating

## 🔐 Environment Variables Set

### Netlify (Functions tab for secrets)
- [ ] `SUPABASE_SERVICE_ROLE_KEY` ⚠️ Functions only!
- [ ] `STRIPE_SECRET_KEY` ⚠️ Functions only!
- [ ] `HEALTH_TOKEN` ⚠️ Functions only!
- [ ] `ALERT_TOKEN` ⚠️ Functions only!
- [ ] `SLACK_WEBHOOK` ⚠️ Functions only!

### Netlify (Safe for build)
- [ ] `SUPABASE_URL`
- [ ] `SUPABASE_ANON_KEY`
- [ ] `STRIPE_WEBHOOK_SECRET` (starts with `whsec_`)
- [ ] `FILE_SIGN_TTL_PATIENT=900`
- [ ] `FILE_SIGN_TTL_STAFF=3600`
- [ ] `FILE_SIGN_TTL_MAX=7200`
- [ ] `NODE_ENV=production`

## 🔔 Monitoring Active

- [ ] **UptimeRobot**: Monitoring `/health?public=1` every 5 min
- [ ] **GitHub Actions**: Smoke test workflow enabled
- [ ] **Alert monitor**: Scheduled every 10 minutes
- [ ] **Slack channel**: Receiving test alerts

## 📊 Database Ready

- [ ] **All migrations run**: No pending SQL files
- [ ] **Test data cleared**: No `@example.com` emails in production
- [ ] **Backups enabled**: Point-in-time recovery active
- [ ] **Functions created**: `get_server_time()`, `find_or_create_master_patient_v2()`

## 🚀 Go/No-Go Decision

### GO Criteria (all must be true):
- ✅ 5-minute validation: **PASSED 5/5**
- ✅ RLS verification: **0 issues**
- ✅ Health status: **healthy**
- ✅ No active alerts
- ✅ Monitoring configured
- ✅ Team notified and ready

### NO-GO Criteria (any true = stop):
- ❌ Any health check component false
- ❌ RLS issues found
- ❌ Secrets exposed in frontend
- ❌ Critical env vars missing
- ❌ Active unresolved alerts
- ❌ Team not ready for launch

## 📋 Launch Sequence

If all GO criteria met:

1. **Final backup**: Export production database
2. **Team notification**: "Going live in 5 minutes"
3. **Deploy to production**: Push to main branch
4. **Verify immediately**:
   ```bash
   ./5-minute-validation.sh https://bewelllifestylecenters.com
   ```
5. **Test critical path**:
   - Submit test BioSync form
   - Process test payment
   - Upload test file
   - Download via patient portal
6. **Monitor for 30 minutes**: Watch audit_log and Slack
7. **All clear**: Notify team of successful launch

---
**Decision Time**: ⬜ GO / ⬜ NO-GO

**Decision Maker**: _________________ **Date/Time**: _________________