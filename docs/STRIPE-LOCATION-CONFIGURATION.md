# Stripe Location-Based Account Configuration

## Overview
This document describes the implementation of location-based Stripe account routing for the Be Well LifeStyle Centers café POS and kiosk systems.

## Configuration

### Frontend (Client-Side)

#### 1. Stripe Test Mode Configuration (`/js/stripe-test-mode.js`)
The main configuration file that manages location-based Stripe keys:

```javascript
// Live keys for each location
locationKeys: {
    birmingham: 'pk_live_51JFk2OLeFHoi9neBTLR6...',  // Birmingham Café account
    berkley: 'pk_live_51NvOYc2ZhfpoiuSEm6r35d857...',  // Berkley Café account  
    uwm: 'pk_live_51SO2X22XpDqczf46rUbpG8ycM...'       // UWM Café account
}
```

**Key Methods:**
- `getLocationPublishableKey(location)` - Returns the correct publishable key for a location
- `detectCurrentLocation()` - Detects location from URL params, localStorage, or global variable
- `getLocationConfig(location)` - Returns terminal configuration for a location

#### 2. POS System (`/staff/cafe-pos.html`)
The POS automatically detects and uses the correct Stripe account based on the selected location:

```javascript
// Location is detected from currentLocation variable
const locationToUse = currentLocation.toLowerCase();
const stripeKey = window.STRIPE_TEST_MODE.getLocationPublishableKey(locationToUse);
stripe = Stripe(stripeKey);
```

#### 3. Kiosk System (`/customer/cafe-kiosk.html`)
The kiosk system similarly uses location-based keys:

```javascript
// Uses STRIPE_TEST_MODE if available
const stripeKey = window.STRIPE_TEST_MODE.getLocationPublishableKey(currentLocation);
const stripe = Stripe(stripeKey);
```

### Backend (Server-Side)

#### 1. Location Configuration Utility (`/netlify/functions/utils/stripe-location-config.js`)
Central utility for managing location-based Stripe accounts on the backend:

```javascript
// Get Stripe instance for a specific location
function getStripeForLocation(location) {
    const stripeSecretKeys = {
        birmingham: process.env.STRIPE_SECRET_KEY_CAFE,  // Using existing CAFE key
        berkley: process.env.STRIPE_SECRET_KEY,          // Using main key for now
        uwm: process.env.STRIPE_SECRET_KEY_UWM           // Dedicated UWM key
    };
    return require('stripe')(secretKey);
}
```

#### 2. Payment Intent Creation
All payment intent endpoints now support location-based routing:

- `/netlify/functions/cafe-pos-payment-intent.js`
- `/netlify/functions/stripe-terminal-payment-intent.js`
- `/netlify/functions/stripe-terminal-connection-token.js`

Example usage:
```javascript
const stripe = getStripeForLocation(location);
const paymentIntent = await stripe.paymentIntents.create({
    amount: amount_cents,
    currency: 'usd',
    metadata: { location: detectedLocation }
});
```

## Environment Variables Required

Add these to your Netlify environment variables:

```bash
# Main/Default key (used for Berkley and fallback)
STRIPE_SECRET_KEY=sk_live_...

# Birmingham Café
STRIPE_SECRET_KEY_CAFE=sk_live_...

# UWM
STRIPE_SECRET_KEY_UWM=sk_live_...

# Other existing keys (Shop, Membership)
STRIPE_SECRET_KEY_SHOP=sk_live_...
STRIPE_SECRET_KEY_MEMBERSHIP=sk_live_...
```

**Note:** To stay within AWS Lambda's 4KB environment variable limit, we're reusing existing keys:
- Birmingham uses `STRIPE_SECRET_KEY_CAFE` (already exists)
- Berkley uses the main `STRIPE_SECRET_KEY`
- UWM has its dedicated key `STRIPE_SECRET_KEY_UWM`

## Location Detection Priority

The system detects location in this order:
1. Explicit `location` parameter in API request
2. URL parameter (`?location=berkley`)
3. localStorage value (`currentLocation`)
4. Global `currentLocation` variable (POS/Kiosk)
5. Default to Birmingham

## Fallback Behavior

If location detection fails or a location-specific key is not configured:
1. Frontend falls back to Birmingham publishable key
2. Backend falls back to Birmingham secret key (via STRIPE_SECRET_KEY)
3. All failures are logged for debugging

## Testing

### Test Mode
Add `?testMode=true` to any URL to use test keys instead of live keys.

### Location Testing
Test different locations:
- POS: Use location selector dropdown
- Kiosk: Add `?location=berkley` or `?location=uwm` to URL
- API: Include `location` in request body

## Terminal Configuration

Each location has specific terminal IDs:
- Birmingham: `tml_NQoAr6ZQJqXGLK`
- Berkley: `tml_NYuqIejojArJJA`
- UWM: `tml_NcCfGn7aRdCtMt`

## Implementation Checklist

- [x] Update `/js/stripe-test-mode.js` with location keys
- [x] Create `/netlify/functions/utils/stripe-location-config.js`
- [x] Update POS to use location-based keys
- [x] Update Kiosk to use location-based keys
- [x] Update payment intent endpoints
- [x] Update terminal connection token endpoint
- [x] Add location to payment metadata
- [ ] Add environment variables to Netlify
- [ ] Test each location's payment flow
- [ ] Monitor Stripe dashboards for correct routing

## Troubleshooting

### Payment goes to wrong account
1. Check browser console for which location/key is being used
2. Verify `currentLocation` variable is set correctly
3. Check payment metadata for location field

### Terminal connection fails
1. Verify terminal is configured for the correct Stripe account
2. Check terminal location ID matches the account
3. Ensure connection token uses correct account

### "No Stripe secret key configured" error
1. Verify environment variables are set in Netlify
2. Check variable names match exactly (case-sensitive)
3. Redeploy after adding environment variables