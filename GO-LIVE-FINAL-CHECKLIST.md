# Go-Live Final Delta Checklist 🚀

Run through this checklist immediately before launch. Check each item:

## 1. Headers Verification ✓
```bash
curl -sI https://<domain>/ | egrep -i "strict-transport|content-security|permissions-policy|x-frame-options|x-content-type-options"
```
Expected output:
- [ ] `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`
- [ ] `Content-Security-Policy-Report-Only: ...` (with report-uri)
- [ ] `Permissions-Policy: ...`
- [ ] `X-Frame-Options: DENY`
- [ ] `X-Content-Type-Options: nosniff`

## 2. Cloudflare Configuration ✓
In Cloudflare Dashboard:
- [ ] SSL/TLS → Minimum TLS Version: **1.2** or higher
- [ ] Network → Disable these ports:
  - [ ] 2052, 2053 (HTTP/HTTPS alternates)
  - [ ] 2082, 2083 (cPanel)
  - [ ] 2086, 2087 (WHM)
  - [ ] 2095, 2096 (Webmail)
  - [ ] 8080, 8443 (Alternative HTTP/HTTPS)
  - [ ] 8880 (Alternative HTTP)
- [ ] Re-run ASV scan after changes

## 3. Netlify Environment Variables ✓
Verify in Netlify → Site Settings → Environment Variables → **Functions** tab:
- [ ] `ALERT_TOKEN` (separate from HEALTH_TOKEN)
- [ ] `ALERT_ALLOWED_IPS` (optional, comma-separated)
- [ ] `FILE_SIGN_TTL_PATIENT` = 900
- [ ] `FILE_SIGN_TTL_STAFF` = 3600
- [ ] `FILE_SIGN_TTL_MAX` = 7200
- [ ] `HEALTH_TOKEN` (40+ chars)
- [ ] `SLACK_WEBHOOK` (https://hooks.slack.com/...)

## 4. Stripe Webhook Configuration ✓
In Stripe Dashboard → Webhooks:
- [ ] Endpoint URL: `https://<domain>/.netlify/functions/stripe-webhook-v2`
- [ ] Signing secret matches `STRIPE_WEBHOOK_SECRET` env var
- [ ] Events selected:
  - [ ] payment_intent.succeeded
  - [ ] payment_intent.payment_failed
  - [ ] payment_intent.canceled
  - [ ] checkout.session.completed
- [ ] No test/dev webhooks pointing to production

## 5. Supabase SQL Execution ✓
Run in SQL Editor:
```sql
-- 1. CSP Reports Table
-- From: /sql/csp-reports-table.sql
CREATE TABLE IF NOT EXISTS csp_reports...

-- 2. Health Check Functions
-- From: /sql/health-check-functions.sql
CREATE OR REPLACE FUNCTION get_server_time()...

-- 3. Verify RLS Coverage
SELECT * FROM verify_rls_coverage() WHERE issue != 'OK';
-- Expected: 0 rows
```

## 6. Alert Monitor Test ✓
```bash
curl -H "Authorization: Bearer $ALERT_TOKEN" \
  https://<domain>/.netlify/functions/alert-monitor
```
- [ ] Returns 200 with `{"alerts_sent": 0}`
- [ ] GitHub Action scheduled
- [ ] Slack webhook receives test message

## 7. CI/CD Configuration ✓
In GitHub → Settings → Branches → main:
- [ ] Require status checks before merging
- [ ] Add "Security - Target Blank Lint" as required check
- [ ] Enforce for administrators

## 8. System Validation ✓
```bash
export HEALTH_TOKEN="your-token"
export ALERT_TOKEN="your-token"

# Test staging first
./testing/5-minute-validation.sh https://staging.<domain>

# Then production
./testing/5-minute-validation.sh https://<domain>
```
- [ ] All checks show ✅ PASSED (5/5)

## 9. CSP Monitoring Setup ✓
- [ ] Deploy with Content-Security-Policy-Report-Only
- [ ] Access `/testing/csp-dashboard.html`
- [ ] Update Supabase credentials in dashboard
- [ ] Verify violations are being logged
- [ ] Plan to monitor for 48 hours before enforcement

## 10. Post-Launch Security ✓
Schedule for within 7 days:
- [ ] Rotate `SUPABASE_SERVICE_ROLE_KEY`
- [ ] Rotate `STRIPE_SECRET_KEY`
- [ ] Rotate `HEALTH_TOKEN` and `ALERT_TOKEN`
- [ ] Document rotation dates in `/SECURITY-HARDENING-FINAL.md`
- [ ] Switch CSP from report-only to enforce (after clean 48h)

---

## 🚦 Final Go/No-Go

### All items checked? 
- [ ] **YES** → Proceed to launch! 🚀
- [ ] **NO** → Address unchecked items first

### Launch approved by:
**Name**: _____________________ **Date/Time**: _____________________

### Post-launch verification (30 min after):
- [ ] Health check still green
- [ ] No spike in CSP violations
- [ ] No Slack alerts fired
- [ ] Test payment processes correctly
- [ ] Test file upload/download works

---

## 🎉 Congratulations!

Once all items are checked, your Master Patient Database is:
- **Secure**: Enterprise-grade security headers and RLS
- **Monitored**: Real-time health checks and alerts
- **Compliant**: HIPAA, PCI, and ASV ready
- **Documented**: Complete audit trail

**Welcome to production!** 🎊