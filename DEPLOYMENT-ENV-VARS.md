# Required Environment Variables

## Netlify Environment Variables Checklist

### Core Database & Auth
- [ ] `SUPABASE_URL` - Your Supabase project URL
- [ ] `SUPABASE_SERVICE_ROLE_KEY` - Service role key (functions only, NEVER expose)
- [ ] `SUPABASE_ANON_KEY` - Anonymous key (safe for frontend)

### Payment Processing
- [ ] `STRIPE_SECRET_KEY` - Stripe secret key (starts with `sk_`)
- [ ] `STRIPE_WEBHOOK_SECRET` - Webhook endpoint secret (starts with `whsec_`)

### Email (if using)
- [ ] `SENDGRID_API_KEY` - SendGrid API key (if email enabled)
- [ ] `EMAIL_FROM` - From email address (e.g., `noreply@bewelllifestylecenters.com`)

### Health Monitoring & Security
- [ ] `HEALTH_TOKEN` - Static bearer token for health endpoint auth
- [ ] `ALERT_TOKEN` - Separate token for alert monitor (optional, falls back to HEALTH_TOKEN)
- [ ] `STAGING_DOMAIN` - Your staging domain for CORS (e.g., `https://staging.bewelllifestylecenters.com`)
- [ ] `ALERT_ALLOWED_IPS` - Comma-separated IP allowlist for alert monitor (optional)

### File Access TTLs
- [ ] `FILE_SIGN_TTL_PATIENT` - Signed URL TTL for patients in seconds (default: 900)
- [ ] `FILE_SIGN_TTL_STAFF` - Signed URL TTL for staff in seconds (default: 3600)
- [ ] `FILE_SIGN_TTL_MAX` - Maximum allowed TTL in seconds (default: 7200)

### Environment
- [ ] `NODE_ENV` - Set to `production` for production deploy

## Setting Environment Variables in Netlify

1. Go to Site Settings → Environment Variables
2. Add each variable with its value
3. **IMPORTANT**: Mark `SUPABASE_SERVICE_ROLE_KEY` as "Sensitive" 
4. Deploy or trigger a rebuild for changes to take effect

## Verification

After setting all variables, test the health endpoint:

```bash
# Test with auth token
curl -H "Authorization: Bearer YOUR_HEALTH_TOKEN" \
  https://your-domain/.netlify/functions/health

# Test public mode (for monitoring services)
curl https://your-domain/.netlify/functions/health?public=1
```

## Security Notes

1. **NEVER** commit these values to Git
2. **NEVER** expose `SUPABASE_SERVICE_ROLE_KEY` in client code
3. Use different values for staging vs production
4. Rotate keys quarterly:
   - Stripe keys
   - Supabase service role key
   - Health token
   - Email API keys

## Monitoring Setup

1. **UptimeRobot/Better Stack**:
   - Monitor: `https://your-domain/.netlify/functions/health?public=1`
   - Expected: 200 OK with `"status": "healthy"`
   - Alert on: Non-200 or status !== "healthy"

2. **Webhook Testing**:
   ```bash
   stripe listen --forward-to https://your-domain/.netlify/functions/stripe-webhook-v2
   ```
   Copy the webhook secret it prints to `STRIPE_WEBHOOK_SECRET`

3. **Health Dashboard**:
   - Internal use: `/testing/health-check-dashboard.html`
   - Requires admin auth or HEALTH_TOKEN