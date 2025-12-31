# Content Security Policy Migration Guide

## 📋 Current Status

The CSP is currently in **Report-Only** mode. This means:
- Violations are logged but NOT blocked
- Users experience no disruption
- You can analyze what would break before enforcing

## 🔍 Monitoring CSP Violations

### 1. View Recent Violations
```sql
-- Most common violations
SELECT 
  (after_data->>'blocked_uri') as blocked_resource,
  (after_data->>'violated_directive') as directive,
  COUNT(*) as count
FROM audit_log
WHERE action = 'CSP_VIOLATION'
AND at > NOW() - INTERVAL '24 hours'
GROUP BY blocked_resource, directive
ORDER BY count DESC
LIMIT 20;

-- Pages with most violations
SELECT 
  (after_data->>'document_uri') as page,
  COUNT(*) as violations
FROM audit_log
WHERE action = 'CSP_VIOLATION'
AND at > NOW() - INTERVAL '24 hours'
GROUP BY page
ORDER BY violations DESC;

-- Unique blocked resources
SELECT DISTINCT
  (after_data->>'blocked_uri') as blocked_resource,
  (after_data->>'violated_directive') as directive
FROM audit_log
WHERE action = 'CSP_VIOLATION'
AND at > NOW() - INTERVAL '7 days'
ORDER BY blocked_resource;
```

### 2. Analyze Patterns

Common false positives to expect:
- Browser extensions (can ignore)
- Analytics scripts (add to CSP if legitimate)
- Third-party widgets (evaluate necessity)
- Inline styles/scripts (refactor if possible)

## 🚀 Migration Steps

### Phase 1: Report-Only (Current - 24-48 hours)
1. Deploy with `Content-Security-Policy-Report-Only`
2. Monitor violations via `/netlify/functions/csp-report`
3. Analyze patterns and adjust policy

### Phase 2: Adjust Policy (Day 2-3)
Based on violations, update `_headers`:

```
# Add legitimate domains to appropriate directives
script-src 'self' [...existing...] https://www.google-analytics.com;
img-src 'self' [...existing...] https://www.googletagmanager.com;
connect-src 'self' [...existing...] https://analytics.google.com;
```

### Phase 3: Enforce CSP (Day 3-7)
When violations are minimal and understood:

1. Change in `_headers`:
   ```diff
   - Content-Security-Policy-Report-Only: [policy]
   + Content-Security-Policy: [policy]
   ```

2. Keep reporting enabled to catch edge cases

3. Monitor for user complaints

## 🛠️ Common Fixes

### Google Analytics
```
script-src 'self' https://www.google-analytics.com https://www.googletagmanager.com;
img-src 'self' https://www.google-analytics.com;
connect-src 'self' https://www.google-analytics.com;
```

### Facebook Pixel
```
script-src 'self' https://connect.facebook.net;
img-src 'self' https://www.facebook.com;
connect-src 'self' https://www.facebook.com;
```

### Intercom/Chat Widgets
```
script-src 'self' https://widget.intercom.io https://js.intercomcdn.com;
frame-src 'self' https://www.intercom-reporting.com;
```

### Inline Styles (if unavoidable)
```
style-src 'self' 'unsafe-inline';  # Try to avoid this
```

Better: Use CSS classes or CSS-in-JS with nonces

## ⚠️ Warning Signs

If you see these, investigate immediately:
- `eval()` usage (refactor code)
- Unknown domains (possible XSS)
- Data URIs in scripts (security risk)
- Blob URLs (unless expected)

## 📊 Success Metrics

Before enforcing CSP:
- < 10 violations per hour from legitimate users
- 0 violations from core functionality
- All third-party services accounted for
- No increase in support tickets

## 🔧 Rollback Plan

If issues after enforcement:
1. Immediate: Change back to Report-Only
2. Deploy within 2 minutes via Netlify
3. Analyze what broke
4. Adjust policy and try again

## 📝 Final CSP Checklist

Before enforcing:
- [ ] 24+ hours in Report-Only mode
- [ ] Analyzed all violation patterns
- [ ] Added all legitimate resources
- [ ] Tested core user flows
- [ ] Documented any 'unsafe-inline' usage
- [ ] Team aware of go-live time
- [ ] Rollback plan ready

---
**Remember**: It's better to be slightly permissive initially than to break production. You can always tighten later!