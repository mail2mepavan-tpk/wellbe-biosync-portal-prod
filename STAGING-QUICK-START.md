# Be Well Staging Environment - Quick Start Guide

## 🚀 Quick Setup Steps

### 1. Create Staging Site on Netlify

1. Go to [Netlify Dashboard](https://app.netlify.com)
2. Click "Add new site" → "Import an existing project"
3. Connect to the same GitHub repository
4. **Site name**: `bewell-staging`
5. **Build settings**:
   - Build command: `echo "Static site - no build required"`
   - Publish directory: `.`
   - Functions directory: `netlify/functions`

### 2. Get Stripe Test Keys

1. Log into [Stripe Dashboard](https://dashboard.stripe.com)
2. Toggle the "Test mode" switch (top right)
3. Go to Developers → API keys
4. Copy your test keys:
   - Publishable key: `pk_test_...`
   - Secret key: `sk_test_...`

### 3. Set Staging Environment Variables

In your staging Netlify site (Site settings → Environment variables), add:

```bash
# Stripe Test Keys
STRIPE_PUBLIC_KEY=pk_test_[your_test_publishable_key]
STRIPE_SECRET_KEY=sk_test_[your_test_secret_key]
STRIPE_TEST_MODE=true

# Supabase (same as production for now)
SUPABASE_URL=https://atkfcwdmmwayzyixlpum.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI
SUPABASE_SERVICE_KEY=[get from production]
SUPABASE_SERVICE_ROLE_KEY=[same as SUPABASE_SERVICE_KEY]

# Notes Database
SUPABASE_NOTES_URL=https://ecobmlezbqjbmsmhjwgi.supabase.co
SUPABASE_NOTES_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVjb2JtbGV6YnFqYm1zbWhqd2dpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MjE2MDg5NjUsImV4cCI6MjAzNzE4NDk2NX0.fqFYqwRH2oB2N4_GfBVX1lCFEXTDLUBYy8tJfFMYiuM

# Email (optional for staging)
EMAIL_USER=[your email]
EMAIL_PASS=[your app password]

# AI Keys (optional for staging)
ANTHROPIC_API_KEY=[if needed]
OPENAI_API_KEY=[if needed]
```

### 4. Update Frontend Files

Add this to the top of all HTML files that use Stripe:

```html
<!-- Add to <head> section -->
<script src="/js/environment-config.js"></script>

<!-- Update Stripe initialization -->
<script>
// Replace any hardcoded Stripe key with:
const stripePublicKey = window.ENV_CONFIG ? 
    window.ENV_CONFIG.stripe.getPublicKey() : 
    'pk_live_51NvOYc2ZhfpoiuSEel120wxNIa3LRcZKlrqK2O3cYti4EDukruYJNvV1b04Ik7dl5AaXWXidsaRy8LE5cS4xqr6U00VLwTUJO3';

const stripe = Stripe(stripePublicKey);

// Optional: Show test mode warning
if (window.ENV_CONFIG && window.ENV_CONFIG.isTestMode()) {
    console.warn('⚠️ Running in TEST MODE - Payments will not be real');
}
</script>
```

### 5. Update Environment Config

Edit `/js/environment-config.js` and replace the TODO with your test key:

```javascript
// Line 48: Replace with your actual test key
return 'pk_test_YOUR_STRIPE_TEST_KEY_HERE';
```

### 6. Deploy to Staging

```bash
# Option 1: Push to Git (auto-deploys)
git add .
git commit -m "Add staging environment configuration"
git push

# Option 2: Manual deploy via Netlify CLI
netlify deploy --site bewell-staging --prod
```

## 📝 Files That Need Stripe Key Updates

Priority files to update with environment-aware Stripe initialization:

1. **Cafe System**:
   - `/staff/cafe-pos.html`
   - `/customer/cafe-kiosk.html`

2. **Booking System**:
   - `/book-appointment-new.html`
   - `/booking-payment-failed.html`
   - `/booking-success.html`

3. **Shop/Retail**:
   - `/shop.html`
   - `/staff/retail-ordering.html`

4. **Membership**:
   - `/signature-circle.html`
   - `/membership-purchase.html`

## 🧪 Testing Your Staging Site

Once deployed, your staging site will be available at:
`https://bewell-staging.netlify.app`

### Test Stripe Payments

Use these test card numbers:
- **Success**: 4242 4242 4242 4242
- **Decline**: 4000 0000 0000 0002
- **Authentication Required**: 4000 0025 0000 3155

### What to Test

1. **Cafe POS**: Create orders and process payments
2. **Booking**: Book appointments with payment auth
3. **Shop**: Purchase products
4. **Check Environment Banner**: Orange banner should appear at top

## 🔍 Verify Setup

1. Visit your staging site
2. Open browser console (F12)
3. You should see:
   ```
   🚀 Be Well Environment: Staging
   💳 Stripe Mode: TEST
   🔗 API Base: https://bewell-staging.netlify.app
   ```

4. Orange banner at top saying "⚠️ Staging Environment | Using TEST Stripe Keys"

## ⚠️ Important Notes

1. **Database**: Currently shares production database - be careful with test data
2. **Emails**: Will still send real emails unless you disable them
3. **Test Payments**: No real money will be charged in test mode
4. **Clean Up**: Remember to clean up test orders/appointments

## 🚨 Troubleshooting

If payments fail:
- Check browser console for errors
- Verify environment variables in Netlify
- Ensure test keys start with `pk_test_` and `sk_test_`
- Check that backend functions are using `STRIPE_TEST_MODE`

## 📚 Next Steps

1. **Separate Test Database** (Recommended):
   - Create new Supabase project for staging
   - Export/import schema from production
   - Update staging environment variables

2. **Add More Test Features**:
   - Test data seeding scripts
   - Automated testing
   - CI/CD pipeline

3. **Team Access**:
   - Invite team members to staging site
   - Set up deployment notifications
   - Create staging documentation