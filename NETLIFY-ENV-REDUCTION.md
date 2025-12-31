# Netlify Environment Variable Reduction Instructions

## The Problem
Your Netlify deployment is failing because environment variables exceed AWS Lambda's 4KB limit.

## Immediate Solution

### Step 1: Remove Duplicate Environment Variables
Go to Netlify → Site Settings → Environment Variables and DELETE these duplicates:

1. **SUPABASE_SERVICE_KEY** - Keep only SUPABASE_SERVICE_ROLE_KEY (they're the same)
2. **STRIPE_SECRET_KEY_BIRMINGHAM_Cafe** - Not needed, using STRIPE_SECRET_KEY_CAFE
3. **SHOP_STRIPE_SECRET_KEY** - Keep only STRIPE_SECRET_KEY_SHOP (they're the same)
4. **SUPABASE_NOTES_URL** - If same as SUPABASE_URL, delete it
5. **SUPABASE_NOTES_ANON_KEY** - If same as SUPABASE_ANON_KEY, delete it

### Step 2: Shorten Long Values
Some environment variables might have unnecessary whitespace or formatting. Check these:
- **ALLOWED_ORIGINS** - Should be a simple comma-separated list without spaces
- **EMAIL_USER** and **EMAIL_PASS** - Make sure no extra whitespace

### Step 3: Temporarily Remove Non-Essential Keys
If still failing, temporarily remove these less critical keys:
- **DROPBOX_ACCESS_TOKEN** - Only if not using Dropbox features
- **EIGHT_BY_EIGHT_API_KEY** - Only if not using 8x8 SMS
- **OPS_EMAIL** - Can hardcode temporarily
- **TT_BYPASS_TURNSTILE**, **TT_INPUT_MODE**, **TT_SKIP_AI** - Development flags

## Long-term Solution
After deployment succeeds, we should:
1. Store configuration in a database instead of environment variables
2. Use a single JSON config for all Stripe keys
3. Implement dynamic configuration loading

## Verification
After making changes:
1. Clear build cache in Netlify
2. Trigger new deployment
3. Check build logs for the 4KB error

## Emergency Workaround
If nothing else works, create a single consolidated environment variable:
```
STRIPE_KEYS_JSON={"default":"sk_live_xxx","cafe":"sk_live_yyy","uwm":"sk_live_zzz"}
```