# 🚨 QUICK FIX: Stripe 401 Error

## The Problem
```
POST https://api.stripe.com/v1/payment_intents 401 (Unauthorized)
```

## The Cause
The STRIPE_SECRET_KEY in Netlify doesn't match the public key being used.

## The Solution (3 Steps)

### Step 1: Get the Correct Secret Key
1. Go to: https://dashboard.stripe.com
2. Make sure you're in account: `acct_1PYWqyRtkYp12VnL`
3. Go to: Developers → API keys
4. Copy the LIVE secret key (starts with `sk_live_`)

### Step 2: Update Netlify
1. Go to: https://app.netlify.com/sites/bewelllifestylecenters/configuration/env
2. Find `STRIPE_SECRET_KEY` (or add it)
3. Paste the secret key from Step 1
4. Click Save

### Step 3: Redeploy
Either:
- Push any small change to trigger deploy, OR
- In Netlify: Deploys → Trigger deploy → Clear cache and deploy

## That's It! 🎉

The café payment system should now work without 401 errors.

## Still Having Issues?

Check if the secret key matches the public key:
- Public key account: `1PYWqyRtkYp12VnL`
- Your secret key should be from the SAME Stripe account

The $31.75 charge that didn't show up in your dashboard was likely processed through a different Stripe account.