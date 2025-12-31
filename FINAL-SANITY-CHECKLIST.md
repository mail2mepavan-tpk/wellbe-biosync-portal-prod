# Final Sanity Pass Checklist

Run this checklist to catch common post-launch issues before they bite.

## 1. Live vs Test Keys ✓
```bash
# Verify in Netlify env vars (Functions tab)
PRODUCTION:
- [ ] STRIPE_SECRET_KEY starts with `sk_live_`
- [ ] STRIPE_WEBHOOK_SECRET from LIVE webhook endpoint
- [ ] SUPABASE_URL is production project
- [ ] SENDGRID_API_KEY is production account

STAGING:
- [ ] STRIPE_SECRET_KEY starts with `sk_test_`
- [ ] STRIPE_WEBHOOK_SECRET from TEST webhook endpoint
- [ ] Different Supabase project
```

**Live Payment Test**: Process $1 real payment and verify webhook → DB → audit

## 2. BAAs & Legal ✓
Document in `/SECURITY-HARDENING-FINAL.md`:
```markdown
## Business Associate Agreements (BAAs)
- [ ] Supabase: Signed _____, Renews _____, Owner: _____
- [ ] Netlify: Signed _____, Renews _____, Owner: _____
- [ ] SendGrid: Signed _____, Renews _____, Owner: _____
- [ ] Stripe: Signed _____, Renews _____, Owner: _____
- [ ] Sentry: Signed _____, Renews _____, Owner: _____
```

## 3. RLS & Service Role ✓
```sql
-- Test with ANON key (should fail)
-- Use Supabase client with anon key
SELECT * FROM master_patients LIMIT 1;
-- Expected: permission denied

-- Verify no anon policies
SELECT tablename, policyname, roles 
FROM pg_policies 
WHERE 'anon' = ANY(roles) 
AND tablename LIKE 'master_%';
-- Expected: 0 rows
```

## 4. Storage Permissions ✓
```javascript
// Test with anon key (should fail)
const { data, error } = await supabase.storage
  .from('patient-files')
  .list();
// Expected: error

// Test expired signed URL
// Wait for TTL to expire, then try URL
// Expected: 403 Forbidden
```

## 5. Headers Actually Served ✓
Test from multiple entry points:
```bash
# Homepage
curl -I https://your-domain.com/ | grep -i "strict-transport"

# Staff area
curl -I https://your-domain.com/staff/ | grep -i "x-frame-options"

# API endpoint (should have different caching)
curl -I https://your-domain.com/.netlify/functions/health?public=1 | grep -i "cache-control"
```

## 6. Cloudflare Configuration ✓
- [ ] SSL/TLS → Overview → Full (strict)
- [ ] SSL/TLS → Edge Certificates → Minimum TLS: 1.2
- [ ] Network → Disable ports: 2052, 2053, 2082, 2083, 2086, 2087, 2095, 2096, 8080, 8443, 8880
- [ ] DNS → DNSSEC: Enabled
- [ ] Run ASV scan after changes

## 7. CSP Rollout ✓
```bash
# Verify report-only mode
curl -I https://your-domain.com | grep -i "report-only"

# Run target="_blank" fixer NOW
node scripts/fix-target-blank-security.js fix
git commit -am "Security: Fix target='_blank' vulnerabilities"
git push

# Monitor dashboard for 48 hours
https://your-domain.com/testing/csp-dashboard.html
```

## 8. Email Authentication ✓
Check DNS records:
- [ ] SPF: `v=spf1 include:sendgrid.net ~all`
- [ ] DKIM: Enabled in SendGrid
- [ ] DMARC: `v=DMARC1; p=quarantine; rua=mailto:dmarc@your-domain.com`

Send test email and check headers for authentication pass.

## 9. Error Hygiene ✓
Test error pages:
```bash
# 404 page (no stack traces)
curl https://your-domain.com/definitely-does-not-exist

# Function error (should return generic message)
curl -X POST https://your-domain.com/.netlify/functions/health
# Should not expose internal errors
```

Verify Sentry PII scrubbing in project settings.

## 10. Backups & Rollback ✓
- [ ] Latest Supabase backup timestamp: _____
- [ ] Backup includes all master_* tables
- [ ] Test restore to staging: Completed _____
- [ ] Rollback plan documented in `/INCIDENT-PLAYBOOK.md`

## 11. Access Review ✓
```sql
-- Count users by role
SELECT 
  raw_user_meta_data->>'role' as role,
  COUNT(*) as count
FROM auth.users
WHERE email LIKE '%@%.%'
GROUP BY role
ORDER BY count DESC;

-- Find test accounts
SELECT email, created_at 
FROM auth.users 
WHERE email LIKE '%test%' OR email LIKE '%example.com';
-- Delete any found

-- Verify 2FA on admin accounts
SELECT email, raw_app_meta_data->>'providers' as auth_methods
FROM auth.users
WHERE raw_user_meta_data->>'role' = 'admin';
```

## 12. Launch Rehearsal ✓
Complete the full rehearsal:
- [ ] Run `/LAUNCH-REHEARSAL-SCRIPT.md` on staging
- [ ] All database verifications pass
- [ ] $1 live payment processes correctly
- [ ] No duplicate webhook processing
- [ ] Rollback tested successfully

---

## 🚦 Final Go/No-Go

### Critical Items (Must be 100%)
- [ ] All production keys verified
- [ ] BAAs documented
- [ ] RLS blocking anon access
- [ ] Headers served correctly
- [ ] CSP in report-only mode
- [ ] Email authentication configured
- [ ] Launch rehearsal successful

### Ready for Launch?
- [ ] YES → Proceed with confidence! 🚀
- [ ] NO → Address remaining items

**Final approval**: _________________ **Date/Time**: _________________

---

**Remember**: First 48 hours are critical. Monitor:
- Health endpoint every hour
- CSP violations trending down
- Audit log for anomalies
- Slack for any alerts

Good luck! You've built something exceptional. 🎉