# 🚨 NETLIFY ENVIRONMENT VARIABLES REQUIRED - URGENT

## Current Issue
The café payment system is failing with Stripe 401 errors because the STRIPE_SECRET_KEY in Netlify doesn't match the public key being used.

## Required Environment Variables

### 1. Go to Netlify Dashboard
Navigate to: https://app.netlify.com/sites/bewelllifestylecenters/configuration/env

### 2. Add/Update These Variables

```bash
# STRIPE CONFIGURATION (CRITICAL - MUST MATCH)
STRIPE_PUBLIC_KEY=pk_live_51PYWqyRtkYp12VnLNhAOtNgxGtWwn4VFfF3L1K4kOb8m6rHjYJTdqCEp2ynOSlVyJW0qMwwK1ZKYDN1UBuJEqFMa00eWM39TF1
STRIPE_SECRET_KEY=[GET THIS FROM YOUR STRIPE DASHBOARD - MUST BE FROM ACCOUNT 1PYWqyRtkYp12VnL]
STRIPE_WEBHOOK_SECRET=[GET THIS FROM STRIPE WEBHOOKS SECTION]

# SUPABASE CONFIGURATION (ALREADY PROVIDED)
SUPABASE_URL=https://atkfcwdmmwayzyixlpum.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImF0a2Zjd2RtbXdheXp5aXhscHVtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTE2NTIzODYsImV4cCI6MjA2NzIyODM4Nn0.VkFA1SIOLgddP-P_KjFdvDyiNdUSgYfbcP5UvOardKI
SUPABASE_SERVICE_ROLE_KEY=[GET FROM SUPABASE DASHBOARD > SETTINGS > API > service_role SECRET]
SUPABASE_SERVICE_KEY=[SAME AS ABOVE]

# EMAIL CONFIGURATION (IF USING EMAIL FEATURES)
EMAIL_USER=[your gmail address]
EMAIL_PASS=[your gmail app password]

# ANTHROPIC API (IF USING AI FEATURES)
ANTHROPIC_API_KEY=[your anthropic api key]
```

## 🔑 Where to Find the Stripe Secret Key

1. **Log into Stripe**: https://dashboard.stripe.com
2. **Check which account you're in** - it should match account ID: `1PYWqyRtkYp12VnL`
3. **Go to**: Developers → API keys
4. **Find**: Secret key for LIVE mode (starts with `sk_live_`)
5. **Important**: The secret key MUST be from the same account as the public key

## 🔍 How to Verify Account Match

The public key `pk_live_51PYWqyRtkYp12VnL...` contains the account ID: `1PYWqyRtkYp12VnL`

Your secret key should be from the same account. You can verify by:
1. In Stripe Dashboard, look at the account selector (top left)
2. The account ID should be: `acct_1PYWqyRtkYp12VnL`

## 📝 Setting Variables in Netlify

### Option 1: Netlify Dashboard (Recommended)
1. Go to: https://app.netlify.com/sites/bewelllifestylecenters/configuration/env
2. Click "Add a variable"
3. Add each key/value pair
4. Click "Save"
5. Deploy site or clear cache and redeploy

### Option 2: Netlify CLI
```bash
# Install Netlify CLI if needed
npm install -g netlify-cli

# Login to Netlify
netlify login

# Link to your site
netlify link

# Set variables
netlify env:set STRIPE_SECRET_KEY "sk_live_YOUR_SECRET_KEY_HERE"
netlify env:set STRIPE_WEBHOOK_SECRET "whsec_YOUR_WEBHOOK_SECRET"
netlify env:set SUPABASE_SERVICE_ROLE_KEY "YOUR_SERVICE_ROLE_KEY"

# Trigger new deploy
netlify deploy --prod
```

## 🚨 Common Issues

### Wrong Stripe Account
- **Symptom**: 401 unauthorized errors
- **Fix**: Make sure secret key is from account `1PYWqyRtkYp12VnL`

### Missing Service Key
- **Symptom**: Database operations fail
- **Fix**: Get service_role key from Supabase dashboard

### Cache Issues
- **Symptom**: Changes don't appear
- **Fix**: Clear cache and redeploy in Netlify

## ✅ Testing After Setup

1. **Test the health endpoint**:
   ```
   https://bewelllifestylecenters.com/.netlify/functions/health?public=1
   ```

2. **Test café catalog**:
   ```
   https://bewelllifestylecenters.com/.netlify/functions/cafe-catalog?location=UWM
   ```

3. **Test a payment**:
   - Go to `/staff/cafe-pos.html`
   - Add items to cart
   - Process a test payment

## 📞 Need Help?

If you're having trouble finding the correct keys:
1. Check if you have multiple Stripe accounts
2. The $31.75 charge mentioned earlier might be in a different account
3. Look for account ID: `acct_1PYWqyRtkYp12VnL` in Stripe

## 🎯 Expected Result

After setting these environment variables correctly:
- ✅ No more Stripe 401 errors
- ✅ Payments process successfully
- ✅ Orders save to database
- ✅ Confirmation screens display
- ✅ All café features work properly