# Security Hardening - Final Mile Checklist

## 🔐 Secrets Management

### Netlify Environment Variables
```bash
# Functions-only variables (not exposed to build):
SUPABASE_SERVICE_ROLE_KEY  # ⚠️ CRITICAL: Functions tab only!
STRIPE_SECRET_KEY          # Functions tab only
HEALTH_TOKEN              # Functions tab only

# Safe for build + functions:
SUPABASE_URL
SUPABASE_ANON_KEY
STRIPE_WEBHOOK_SECRET
SENDGRID_API_KEY
EMAIL_FROM
NODE_ENV
STAGING_DOMAIN
```

### Rotation Schedule
Set calendar reminders for:
- **Quarterly**: All API keys and tokens
- **On breach**: Immediately rotate affected keys
- **On employee departure**: Rotate all admin tokens

### GitHub Actions Secrets
- Use environment-scoped secrets (staging vs production)
- Never echo JSON responses that might contain keys
- Use `::add-mask::` for any sensitive output

## 🔒 TLS/SSL Configuration

### Cloudflare Settings
1. SSL/TLS → Overview → **Full (strict)**
2. SSL/TLS → Edge Certificates → **Minimum TLS Version: 1.2**
3. SSL/TLS → Edge Certificates → **Always Use HTTPS: ON**
4. SSL/TLS → Edge Certificates → **Automatic HTTPS Rewrites: ON**

### Security Headers (Cloudflare Page Rules or Workers)
```
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Referrer-Policy: strict-origin-when-cross-origin
```

## 🌐 CORS & Storage Security

### Environment Variables for TTL
Add to Netlify:
```
FILE_SIGN_TTL_PATIENT=900     # 15 minutes
FILE_SIGN_TTL_STAFF=3600      # 60 minutes
FILE_SIGN_TTL_MAX=7200        # 2 hours max
```

### Update patient-file-access.js
```javascript
// Add TTL limits based on user type
const ttl = isPatientAccess 
    ? Math.min(parseInt(process.env.FILE_SIGN_TTL_PATIENT || '900'), 3600)
    : Math.min(parseInt(process.env.FILE_SIGN_TTL_STAFF || '3600'), 7200);

const { data: signedUrl, error: urlError } = await supabase.storage
    .from('patient-files')
    .createSignedUrl(normalizedPath, ttl);
```

## 📧 Email Security

### SendGrid Configuration
1. **Sender Authentication**:
   - Add SPF record: `v=spf1 include:sendgrid.net ~all`
   - Enable DKIM in SendGrid settings
   - Set DMARC: `v=DMARC1; p=quarantine; rua=mailto:dmarc@bewelllifestylecenters.com`

2. **Link Tracking**:
   - Disable click tracking for patient emails (privacy)
   - Use your domain for links, not SendGrid's

## 🔍 Logging & PII Protection

### Sentry Configuration
```javascript
Sentry.init({
    dsn: process.env.SENTRY_DSN,
    beforeSend(event) {
        // Redact sensitive headers
        if (event.request?.headers) {
            delete event.request.headers['Authorization'];
            delete event.request.headers['Cookie'];
            delete event.request.headers['Set-Cookie'];
        }
        
        // Redact any *_KEY from extra data
        if (event.extra) {
            Object.keys(event.extra).forEach(key => {
                if (key.includes('KEY') || key.includes('TOKEN')) {
                    event.extra[key] = '[REDACTED]';
                }
            });
        }
        
        return event;
    },
    // Don't capture personal data
    beforeBreadcrumb(breadcrumb) {
        if (breadcrumb.category === 'console' && 
            breadcrumb.message?.includes('patient')) {
            return null; // Drop the breadcrumb
        }
        return breadcrumb;
    }
});
```

## 🛡️ RLS Verification

Run this SQL to verify all tables have proper RLS:
```sql
-- From /sql/verify-rls-coverage.sql
SELECT * FROM verify_rls_coverage() WHERE issue != 'OK';
SELECT * FROM find_permissive_policies();
```

## 📋 Compliance Documentation

### Required BAAs (Store in `/compliance/` folder)
- [ ] Supabase BAA
- [ ] Netlify BAA (or documented controls)
- [ ] SendGrid BAA
- [ ] Stripe BAA
- [ ] Slack BAA (if PHI in alerts)

### Access Controls
1. **Enforce 2FA** for:
   - Supabase (all team members)
   - Netlify (all team members)
   - GitHub (all contributors)
   - Stripe (all users)

2. **Quarterly Access Review**:
   ```sql
   -- List all users with access
   SELECT 
       email,
       raw_user_meta_data->>'role' as role,
       created_at,
       last_sign_in_at
   FROM auth.users
   ORDER BY last_sign_in_at DESC;
   ```

## 🔄 Backup & Recovery

### Test Recovery Procedure
1. Create test database in Supabase
2. Restore from production backup
3. Verify:
   - All tables restored
   - RLS policies active
   - Functions working
   - Storage accessible
4. Document RTO: _____ minutes
5. Document RPO: _____ minutes

### Automated Backup Verification
```sql
-- Add to health check or run weekly
SELECT 
    CASE 
        WHEN MAX(created_at) > NOW() - INTERVAL '25 hours' 
        THEN 'OK' 
        ELSE 'WARNING: No recent backup!' 
    END as backup_status
FROM pg_stat_user_tables
WHERE schemaname = 'public';
```

## 🚀 Monitoring & Alerting

### Set Up These Alerts

1. **Stripe Webhook Failures**
   - Monitor: `audit_log.action = 'WEBHOOK_ERROR'`
   - Threshold: 3 in 5 minutes
   - Alert: Slack + PagerDuty

2. **Failed Login Attempts**
   - Monitor: Auth logs for repeated failures
   - Threshold: 10 from same IP in 5 minutes
   - Action: Auto-block IP for 1 hour

3. **Storage Quota**
   - Monitor: Supabase dashboard
   - Alert: At 80% capacity
   - Action: Clean up old health check files

4. **Certificate Expiry**
   - Monitor: SSL certificate expiry
   - Alert: 30 days before expiry
   - Use: Uptime Robot or Better Stack

## 🔴 Rate Limiting

### Add to health.js
```javascript
// Simple in-memory rate limiter
const rateLimitMap = new Map();
const RATE_LIMIT = 30; // requests
const WINDOW = 60000; // 1 minute

function checkRateLimit(ip) {
    const now = Date.now();
    const userLimits = rateLimitMap.get(ip) || [];
    
    // Clean old entries
    const recentRequests = userLimits.filter(time => now - time < WINDOW);
    
    if (recentRequests.length >= RATE_LIMIT) {
        return false; // Rate limited
    }
    
    recentRequests.push(now);
    rateLimitMap.set(ip, recentRequests);
    
    // Clean up map periodically
    if (rateLimitMap.size > 1000) {
        const cutoff = now - WINDOW;
        for (const [key, times] of rateLimitMap.entries()) {
            if (times.every(t => t < cutoff)) {
                rateLimitMap.delete(key);
            }
        }
    }
    
    return true;
}

// In handler:
const clientIp = event.headers['x-forwarded-for'] || 'unknown';
if (!checkRateLimit(clientIp)) {
    return {
        statusCode: 429,
        body: JSON.stringify({ error: 'Too many requests' })
    };
}
```

## ✅ Final Security Scan

Before go-live, run:
1. **OWASP ZAP** scan on staging
2. **SSL Labs** test: https://www.ssllabs.com/ssltest/
3. **Security Headers** test: https://securityheaders.com/
4. **Lighthouse** audit for best practices

---
**Remember**: Security is never "done" - schedule monthly reviews!