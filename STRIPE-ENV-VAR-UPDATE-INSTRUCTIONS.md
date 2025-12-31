# Stripe Environment Variable Update Instructions

## What Changed
To resolve the AWS Lambda 4KB environment variable limit error, I've updated the stripe-location-config.js to use existing environment variables instead of creating new ones.

## Configuration Changes

### stripe-location-config.js Updates
The file now maps locations to environment variables as follows:
- **Birmingham**: Uses `STRIPE_SECRET_KEY_CAFE` (already exists in Netlify)
- **Berkley**: Uses `STRIPE_SECRET_KEY` (main key, already exists)
- **UWM**: Uses `STRIPE_SECRET_KEY_UWM` (you just added this)

### Netlify Environment Variables

#### Variables to REMOVE (if they exist):
- `STRIPE_SECRET_KEY_BIRMINGHAM_Cafe` 
- `STRIPE_SECRET_KEY_BERKLEY`

#### Variables to KEEP:
- `STRIPE_SECRET_KEY` (main key - now used for Berkley)
- `STRIPE_SECRET_KEY_CAFE` (now used for Birmingham)
- `STRIPE_SECRET_KEY_UWM` (for UWM location)
- `STRIPE_SECRET_KEY_SHOP` (existing)
- `STRIPE_SECRET_KEY_MEMBERSHIP` (existing)

## Verification Steps

1. Go to Netlify > Site Settings > Environment Variables
2. Remove the old Birmingham and Berkley specific keys if they exist
3. Ensure the 5 keys listed above are present
4. Clear cache and deploy

## Code Location
Updated file: `/netlify/functions/utils/stripe-location-config.js`

The system will now work with fewer environment variables while maintaining the same functionality for all three locations.