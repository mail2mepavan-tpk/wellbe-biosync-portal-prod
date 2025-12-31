# Netlify WAF Setup for PCI Compliance

## 1. Check Your Current Plan

1. Log into Netlify Dashboard
2. Go to Team Settings → Billing
3. Check if you have Enterprise plan (WAF is Enterprise-only)

## 2. If You Have Enterprise Plan:

### Enable WAF:
1. Go to Site Settings → Security → WAF
2. Enable "Web Application Firewall"
3. Configure these rules:

```
# XSS Protection Rules
- Block requests containing <script tags
- Block requests containing javascript:
- Block encoded XSS attempts (%3C, %3E)
- Block common XSS patterns (onclick, onerror, onload)
```

### Add Custom WAF Rules:
```json
{
  "rules": [
    {
      "name": "Block XSS in URLs",
      "action": "block",
      "conditions": [
        {
          "type": "url_path",
          "operator": "contains",
          "value": ["<script", "javascript:", "%3Cscript", "onclick", "onerror"]
        }
      ]
    },
    {
      "name": "Block Suspicious File Extensions",
      "action": "block",
      "conditions": [
        {
          "type": "url_path",
          "operator": "ends_with",
          "value": [".pl", ".cgi", ".php", ".asp"]
        }
      ]
    }
  ]
}
```

## 3. If You Don't Have Enterprise Plan:

You have two options:
1. Upgrade to Enterprise (contact Netlify sales)
2. Use Cloudflare (see CLOUDFLARE_SETUP.md)

## 4. Additional Netlify Security Settings:

### Enable these in Site Settings → Security:
- [x] Force HTTPS
- [x] Automatic HTTPS rewrites
- [x] Security headers (already configured in netlify.toml)

### Add Edge Functions for Security:
Create `netlify/edge-functions/security-check.js`:

```javascript
export default async (request, context) => {
  const url = new URL(request.url);
  
  // Check for XSS patterns
  if (url.href.match(/<script|javascript:|%3C|%3E|onclick|onerror/i)) {
    return Response.redirect(url.origin, 301);
  }
  
  return context.next();
};

export const config = {
  path: "/*"
};
```

## 5. Contact Netlify Support:

Email: support@netlify.com

Subject: PCI Compliance - XSS Vulnerability in HTTP to HTTPS Redirect

Message:
```
Hi Netlify Support,

We're experiencing a PCI compliance failure due to XSS vulnerability in HTTP to HTTPS redirects.

Site: bewelllifestylecenters.com
Issue: When accessing http://bewelllifestylecenters.com/test?"><script>alert(1)</script>
The redirect preserves the script tags instead of sanitizing them.

PCI Scan Details:
- Vulnerability: 86714 - Web Server Vulnerable to Redirection Page Cross-Site Scripting
- Severity: Medium (CVSS 6.4)
- IP: 75.2.60.5

Can you help us:
1. Enable proper URL sanitization in HTTP to HTTPS redirects
2. Confirm if WAF can help prevent this
3. Provide guidance on best practices for PCI compliance

Thank you!
```

## 6. Testing After Implementation:

Run these tests:
```bash
# Test XSS attempt (should redirect to home)
curl -I "http://bewelllifestylecenters.com/test?\"><script>alert(1)</script>"

# Test normal redirect (should work normally)
curl -I "http://bewelllifestylecenters.com/book-an-appointment"
```

Expected result: First request redirects to home page, second redirects normally.