# Final Security Audit Checklist

## 🔒 TLS/SSL Configuration

### Cloudflare Settings
- [ ] SSL/TLS → Overview → **Full (strict)**
- [ ] SSL/TLS → Edge Certificates:
  - [ ] Minimum TLS Version: **1.2** (or 1.3)
  - [ ] Opportunistic Encryption: **ON**
  - [ ] TLS 1.3: **ON**
  - [ ] Automatic HTTPS Rewrites: **ON**
  - [ ] Always Use HTTPS: **ON**

### Disable Unused Ports
In Cloudflare → Network → Disable these legacy ports:
- [ ] 2052 (HTTP)
- [ ] 2053 (HTTPS)
- [ ] 2082 (HTTP)
- [ ] 2083 (HTTPS)
- [ ] 2086 (HTTP)
- [ ] 2087 (HTTPS)
- [ ] 2095 (HTTP)
- [ ] 2096 (HTTPS)
- [ ] 8880 (HTTP)
- [ ] 8443 (HTTPS)

Keep only: 80 (HTTP → redirect) and 443 (HTTPS)

## 🛡️ Security Headers

Headers file created at `/_headers` with:
- ✅ HSTS with preload
- ✅ CSP with strict defaults
- ✅ X-Frame-Options: DENY
- ✅ X-Content-Type-Options: nosniff
- ✅ Referrer-Policy: no-referrer
- ✅ Permissions-Policy disabling unused features

### Verify Headers
After deployment, test at:
- https://securityheaders.com/
- https://observatory.mozilla.org/

Expected grade: **A** or better

## 💾 Caching Strategy

### API Endpoints
- ✅ Health check: `Cache-Control: no-store`
- ✅ Alert monitor: `Cache-Control: no-store`
- ✅ All functions: `no-store, no-cache, must-revalidate`

### Static Assets
- ✅ CSS/JS: `max-age=31536000, immutable`
- ✅ Images: `max-age=31536000, immutable`
- ✅ HTML: `no-cache, must-revalidate`

## 🚦 Rate Limiting

### Alert Monitor
- ✅ Configurable via `ALERT_RATE_WINDOW` and `ALERT_RATE_MAX`
- ✅ Default: 30 requests per 10 minutes
- ✅ Returns 429 with retry-after header
- ✅ IP-based tracking with cleanup

### Health Check
- ⚠️ Consider adding if public endpoint gets abused
- Current: Relies on monitoring service politeness

## 🔐 Environment Separation

### Stripe Webhooks
- [ ] Production webhook secret: `whsec_prod_xxx`
- [ ] Staging webhook secret: `whsec_test_xxx`
- [ ] Different endpoints configured in Stripe dashboard
- [ ] Test mode events stay in staging

### Database
- [ ] Production has no test data
- [ ] Staging uses separate Supabase project
- [ ] No cross-environment connections

## 🗝️ Secrets Placement

### Netlify Functions Environment (NOT build)
- [ ] `SUPABASE_SERVICE_ROLE_KEY`
- [ ] `STRIPE_SECRET_KEY`
- [ ] `HEALTH_TOKEN`
- [ ] `ALERT_TOKEN`
- [ ] `SLACK_WEBHOOK`

### Safe for Build Environment
- [ ] `SUPABASE_URL`
- [ ] `SUPABASE_ANON_KEY`
- [ ] All other non-sensitive configs

## 📊 PII Protection

### Sentry Configuration
```javascript
// Verify this is in your Sentry init:
beforeSend(event) {
    // Redact emails
    JSON.stringify(event).replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, '[REDACTED_EMAIL]');
    
    // Redact phone numbers
    JSON.stringify(event).replace(/\b\d{3}[-.]?\d{3}[-.]?\d{4}\b/g, '[REDACTED_PHONE]');
    
    // Redact SSN patterns
    JSON.stringify(event).replace(/\b\d{3}-\d{2}-\d{4}\b/g, '[REDACTED_SSN]');
    
    return event;
}
```

### Log Retention
- [ ] Netlify Functions logs: 7 days
- [ ] Sentry events: 30 days
- [ ] Audit logs: 7 years (HIPAA requirement)

## 🔄 Disaster Recovery

### RTO/RPO Test
- [ ] Performed restore from backup on staging
- [ ] Documented RTO: _____ minutes
- [ ] Documented RPO: _____ hours
- [ ] Runbook updated with findings

### Backup Verification
- [ ] Supabase PITR enabled
- [ ] Retention >= 7 days
- [ ] Storage backups configured
- [ ] Backup restore tested

## 📋 Compliance

### BAAs Executed
- [ ] Supabase
- [ ] Netlify
- [ ] SendGrid
- [ ] Stripe
- [ ] Sentry
- [ ] Store in `/compliance/` folder

### Access Controls
- [ ] 2FA enforced on all admin accounts
- [ ] Quarterly access review scheduled
- [ ] Audit logs monitored

## 🎯 Final Validation

Run these commands one last time:

```bash
# 1. Security headers test
curl -I https://your-domain.com | grep -E "(Strict-Transport|X-Frame|X-Content|CSP)"

# 2. TLS test
nmap --script ssl-enum-ciphers -p 443 your-domain.com

# 3. Full validation
./testing/5-minute-validation.sh https://your-domain.com

# 4. RLS check
# In Supabase:
SELECT * FROM verify_rls_coverage() WHERE issue != 'OK';
```

## ✅ Sign-Off

By checking this box, I confirm all security measures are in place:

- [ ] All items above are checked
- [ ] 5-minute validation passes
- [ ] Team is prepared for launch
- [ ] Incident playbook is accessible

**Security Officer**: ___________________ **Date**: ___________________

**Technical Lead**: ___________________ **Date**: ___________________

---
🚀 **You're cleared for launch!**