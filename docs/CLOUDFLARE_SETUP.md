# Cloudflare Setup for PCI Compliance & Security

## Why Cloudflare?
- **Free plan** includes WAF and security features
- Fixes XSS redirect issues at the edge
- Better control over redirects and security
- Improves performance with CDN

## Step-by-Step Setup Guide:

### 1. Create Cloudflare Account
1. Go to https://cloudflare.com
2. Sign up for free account
3. Click "Add a Site"
4. Enter: bewelllifestylecenters.com

### 2. Update DNS Settings
Cloudflare will scan your current DNS records. You'll need to:

1. **Change nameservers** at your domain registrar to:
   ```
   - nama.cloudflare.com
   - tara.cloudflare.com
   (Cloudflare will show you the exact ones)
   ```

2. **Verify DNS records** - Make sure these exist:
   ```
   Type | Name | Content
   A    | @    | 75.2.60.5
   CNAME| www  | bewelllifestylecenters.netlify.app
   ```

### 3. Configure Security Settings

#### A. SSL/TLS Settings:
1. Go to SSL/TLS → Overview
2. Set to "Full (strict)"
3. Enable "Always Use HTTPS"
4. Enable "Automatic HTTPS Rewrites"

#### B. Security → WAF:
1. Go to Security → WAF
2. Create custom rule:

**Rule Name**: Block XSS Attempts
```
When incoming requests match:
- URI Query String contains "<script"
- OR URI Query String contains "javascript:"
- OR URI Query String contains "%3Cscript"
- OR URI Query String contains "onclick"
- OR URI Query String contains "onerror"
- OR URI Path contains ".pl"
- OR URI Path contains ".cgi"
- OR URI Path contains ".php"

Then: Block
```

#### C. Page Rules (Free - 3 rules):
1. Go to Rules → Page Rules
2. Create Rule:
   ```
   URL: http://*bewelllifestylecenters.com/*
   Setting: Always Use HTTPS
   ```

### 4. Transform Rules for Sanitization

Go to Rules → Transform Rules → URL Rewrite

Create rule:
```
Name: Sanitize XSS Redirects
When: URI Query String contains any("<", ">", "script", "javascript:")
Then: Rewrite to: Static → /
```

### 5. Additional Security (Free Features):

#### Enable these in Security settings:
- [x] Browser Integrity Check
- [x] Challenge Passage: 30 minutes
- [x] Security Level: Medium

#### In Scrape Shield:
- [x] Email Address Obfuscation
- [x] Server-side Excludes

### 6. Firewall Rules for PCI Compliance:

Create these rules in Security → WAF → Custom Rules:

**Rule 1: Block Common Attack Patterns**
```
(http.request.uri.query contains "<" or 
 http.request.uri.query contains ">" or
 http.request.uri.query contains "javascript:" or
 http.request.uri.query contains "onclick" or
 http.request.uri.query contains "onerror")
Action: Block
```

**Rule 2: Block Suspicious File Extensions**
```
(http.request.uri.path ends_with ".pl" or
 http.request.uri.path ends_with ".cgi" or
 http.request.uri.path ends_with ".php" or
 http.request.uri.path ends_with ".asp")
Action: Block
```

**Rule 3: Rate Limiting**
```
(rate(5 minutes) > 100)
Action: Challenge
```

### 7. Test Configuration:

After DNS propagation (5-30 minutes):

```bash
# Test XSS blocking
curl -I "https://bewelllifestylecenters.com/test?<script>alert(1)</script>"
# Should return: 403 Forbidden

# Test normal access
curl -I "https://bewelllifestylecenters.com/"
# Should return: 200 OK
```

### 8. Configure Netlify for Cloudflare:

In Netlify:
1. Go to Domain Settings
2. Remove custom domain (temporarily)
3. Re-add domain
4. Choose "Configure manually"
5. Point to Cloudflare DNS

### 9. Monitoring & Alerts:

In Cloudflare:
1. Go to Analytics → Security
2. Set up notifications for:
   - Firewall events
   - DDoS attacks
   - SSL certificate issues

## Benefits for PCI Compliance:

1. **XSS Protection**: Blocks malicious scripts before they reach your server
2. **DDoS Protection**: Free DDoS mitigation
3. **SSL/TLS**: Enforces HTTPS everywhere
4. **WAF**: Web Application Firewall blocks common attacks
5. **Bot Protection**: Blocks malicious bots
6. **Audit Logs**: Track all security events

## Cost:
- **Free Plan**: Includes all features mentioned above
- **Pro Plan ($25/month)**: More WAF rules, image optimization, mobile redirect
- **Business Plan ($250/month)**: Custom SSL, advanced DDoS, PCI compliance reports

## Support:
- Free plan: Community support
- Paid plans: Email/chat support
- PCI compliance help: Available on Business plan