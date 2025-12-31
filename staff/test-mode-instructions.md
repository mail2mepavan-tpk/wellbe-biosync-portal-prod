# Stripe Test Mode Instructions for Be Well POS & Kiosk

## Quick Start - Enable Test Mode

### 1. Access Test Mode
Simply add `?testMode=true` to the URL:
- **POS Test Mode**: `/staff/cafe-pos.html?testMode=true`
- **Kiosk Test Mode**: `/customer/cafe-kiosk.html?testMode=true`

### 2. Visual Indicators
When in test mode, you'll see:
- 🟧 **Orange banner** at the top saying "STRIPE TEST MODE ACTIVE"
- Console logs showing test configuration
- Button to "Exit Test Mode"

### 3. What You Need to Add

#### A. Get Your Stripe Test Keys
1. Log into Stripe Dashboard
2. Toggle to **Test Mode** (switch at top right)
3. Go to **Developers → API Keys**
4. Copy your test publishable key (starts with `pk_test_`)

#### B. Create Test Terminal Locations
1. Still in Test Mode in Stripe Dashboard
2. Go to **Terminal → Locations**
3. Create test locations for each site:
   - Birmingham Test
   - Berkley Test
   - UWM Test
4. Note the location IDs (start with `tml_`)

#### C. Update the Configuration
Edit `/js/stripe-test-mode.js` and add:

```javascript
test: {
    publishableKey: 'pk_test_YOUR_KEY_HERE', // Your test publishable key
    terminalConfig: {
        birmingham: {
            location: 'tml_YOUR_TEST_BIRMINGHAM_ID',
            reader: 'simulated' // or 'tmr_YOUR_TEST_READER_ID'
        },
        berkley: {
            location: 'tml_YOUR_TEST_BERKLEY_ID',
            reader: 'simulated' // or 'tmr_YOUR_TEST_READER_ID'
        },
        uwm: {
            location: 'tml_YOUR_TEST_UWM_ID',
            reader: 'simulated' // or 'tmr_YOUR_TEST_READER_ID'
        }
    }
}
```

### 4. Testing Options

#### A. Simulated Reader (No Hardware Needed)
- Uses `reader: 'simulated'` in config
- Perfect for testing payment flow
- Simulates successful payments instantly

#### B. Physical S700 in Test Mode
1. Register S700 to test location in Stripe Dashboard
2. Update config with actual reader ID: `reader: 'tmr_FT7...'`
3. Use Stripe test cards (order from Dashboard shop)
4. Test card PIN is usually `1234`

### 5. Test Payment Flow

1. **Enable test mode**: Add `?testMode=true` to URL
2. **Add items** to cart normally
3. **Process payment**:
   - With simulated: Click through payment flow
   - With physical: Insert/tap test card
4. **Check webhook**: Payment intent should show in test dashboard
5. **Exit test mode**: Click banner button or remove URL parameter

### 6. Environment Isolation

✅ **Safe because**:
- Test mode uses completely different Stripe keys
- Test payments go to test dashboard only
- No real charges possible in test mode
- Visual indicators prevent confusion
- Easy toggle on/off

### 7. Backend Configuration

For complete testing, also update your Netlify environment variables:
- Add `STRIPE_TEST_SECRET_KEY` for test mode
- Add `STRIPE_TEST_WEBHOOK_SECRET` for test webhooks
- Update serverless functions to check for test mode flag

### 8. Quick Commands

```javascript
// Enable test mode programmatically
localStorage.setItem('stripeTestMode', 'true');
window.location.reload();

// Check current mode
console.log(STRIPE_TEST_MODE.isTestMode);

// Exit test mode
STRIPE_TEST_MODE.disable();

// Toggle test mode
STRIPE_TEST_MODE.toggle();
```

## Next Steps

1. **Get test API keys** from Stripe Dashboard
2. **Update** `/js/stripe-test-mode.js` with your keys
3. **Test** one transaction in simulated mode
4. **Register** S700s to test locations if needed
5. **Run** physical test with test cards

This gives you complete testing capability without affecting production!