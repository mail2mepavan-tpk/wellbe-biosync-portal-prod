# Be Well Website Staging Environment Setup Guide

## Current Environment Analysis

### 1. **Current Deployment Setup**
The Be Well website is currently deployed on Netlify with the following configuration:

- **Production Site**: https://bewelllifestylecenters.com
- **Netlify Site**: bewelllifestylecenters on Netlify
- **Build Directory**: `.` (root directory)
- **Functions Directory**: `netlify/functions`
- **Node Version**: Handled by Netlify automatically

### 2. **Environment Variables Structure**

The site uses several environment variables for different services:

#### Primary Supabase (Main Database)
```
SUPABASE_URL=https://atkfcwdmmwayzyixlpum.supabase.co
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_KEY=[Service role key from Supabase dashboard]
SUPABASE_SERVICE_ROLE_KEY=[Same as SUPABASE_SERVICE_KEY]
```

#### Notes Database (Separate Instance)
```
SUPABASE_NOTES_URL=https://ecobmlezbqjbmsmhjwgi.supabase.co
SUPABASE_NOTES_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

#### Stripe Payment Processing
```
STRIPE_PUBLIC_KEY=pk_live_51NvOYc2ZhfpoiuSEel120wxNIa3LRcZKlrqK2O3cYti4EDukruYJNvV1b04Ik7dl5AaXWXidsaRy8LE5cS4xqr6U00VLwTUJO3
STRIPE_SECRET_KEY=[Your live secret key]
```

#### Additional Services
```
EMAIL_USER=[Gmail address for notifications]
EMAIL_PASS=[App-specific password]
OPENAI_API_KEY=[OpenAI API key]
ANTHROPIC_API_KEY=[Claude API key]
```

### 3. **Current Stripe Integration Points**

The site has multiple Stripe integrations:

1. **Cafe POS System** (`/staff/cafe-pos.html`)
   - Payment intent creation
   - Terminal integration for card readers
   - Order processing

2. **Booking System** (`/book-appointment-new.html`)
   - Appointment payment authorization
   - Checkout sessions
   - Payment capture/cancellation

3. **Shop/Retail** (`/shop.html`)
   - Product purchases
   - Gift cards

4. **Membership System**
   - Signature Circle subscriptions
   - Recurring payments

## Staging Environment Setup Plan

### Step 1: Create Separate Netlify Site for Staging

1. **Create New Netlify Site**
   ```bash
   # In Netlify dashboard:
   # 1. Click "Add new site"
   # 2. Import from Git
   # 3. Connect to same repository
   # 4. Name it: bewell-staging
   ```

2. **Configure Build Settings**
   - Build command: `echo "Static site - no build required"`
   - Publish directory: `.`
   - Functions directory: `netlify/functions`

### Step 2: Set Up Test Environment Variables

Create a new set of environment variables in the staging Netlify site:

#### Test Stripe Keys
```
STRIPE_PUBLIC_KEY=pk_test_[Your test public key]
STRIPE_SECRET_KEY=sk_test_[Your test secret key]
STRIPE_TEST_MODE=true
```

#### Test Supabase (Option 1: Separate Project)
```
SUPABASE_URL=https://[test-project].supabase.co
SUPABASE_ANON_KEY=[Test project anon key]
SUPABASE_SERVICE_KEY=[Test project service key]
```

#### Test Supabase (Option 2: Same Project with Prefix)
```
# Use same Supabase but prefix all table operations
DATABASE_PREFIX=staging_
```

### Step 3: Create Environment-Aware Configuration

Create a new file `js/environment-config.js`:

```javascript
// Environment Configuration
window.ENV_CONFIG = {
    // Detect environment based on hostname
    getEnvironment: function() {
        const hostname = window.location.hostname;
        if (hostname.includes('staging') || hostname.includes('test')) {
            return 'staging';
        }
        if (hostname === 'localhost' || hostname === '127.0.0.1') {
            return 'development';
        }
        return 'production';
    },
    
    // Get Stripe public key based on environment
    getStripePublicKey: function() {
        const env = this.getEnvironment();
        if (env === 'staging' || env === 'development') {
            return 'pk_test_YOUR_TEST_KEY_HERE';
        }
        return window.CAFE_STRIPE_PUBLIC_KEY || 'pk_live_51NvOYc2ZhfpoiuSEel120wxNIa3LRcZKlrqK2O3cYti4EDukruYJNvV1b04Ik7dl5AaXWXidsaRy8LE5cS4xqr6U00VLwTUJO3';
    },
    
    // Get API endpoints based on environment
    getAPIEndpoint: function(endpoint) {
        const env = this.getEnvironment();
        if (env === 'staging') {
            return `https://bewell-staging.netlify.app/.netlify/functions/${endpoint}`;
        }
        return `/.netlify/functions/${endpoint}`;
    },
    
    // Check if in test mode
    isTestMode: function() {
        return this.getEnvironment() !== 'production';
    },
    
    // Get database table name with optional prefix
    getTableName: function(table) {
        const env = this.getEnvironment();
        if (env === 'staging' && window.USE_TABLE_PREFIX) {
            return `staging_${table}`;
        }
        return table;
    }
};
```

### Step 4: Update Backend Functions for Test Mode

Modify Netlify functions to handle test mode. Example for `cafe-pos-payment-intent.js`:

```javascript
const isTestMode = process.env.STRIPE_TEST_MODE === 'true';
const stripeKey = isTestMode ? process.env.STRIPE_TEST_SECRET_KEY : process.env.STRIPE_SECRET_KEY;
const stripe = require('stripe')(stripeKey);

// Add test mode indicator to responses
if (isTestMode) {
    console.log('🧪 Running in TEST MODE');
}
```

### Step 5: Update Frontend Files

Update all HTML files that use Stripe to check for environment:

```javascript
// Replace hardcoded Stripe key
const stripePublicKey = window.ENV_CONFIG ? 
    window.ENV_CONFIG.getStripePublicKey() : 
    'pk_live_51NvOYc2ZhfpoiuSEel120wxNIa3LRcZKlrqK2O3cYti4EDukruYJNvV1b04Ik7dl5AaXWXidsaRy8LE5cS4xqr6U00VLwTUJO3';

const stripe = Stripe(stripePublicKey);

// Show test mode indicator
if (window.ENV_CONFIG && window.ENV_CONFIG.isTestMode()) {
    console.log('⚠️ Running in TEST MODE - Using test Stripe keys');
}
```

### Step 6: Create Deployment Scripts

Create `deploy-staging.sh`:
```bash
#!/bin/bash
echo "Deploying to staging environment..."

# Add staging indicator file
echo "STAGING" > .environment

# Deploy to staging site
netlify deploy --site bewell-staging --prod

# Remove staging indicator
rm .environment
```

### Step 7: Database Strategy for Staging

#### Option A: Separate Supabase Project (Recommended)
1. Create new Supabase project for staging
2. Export schema from production
3. Import to staging project
4. Update staging environment variables

#### Option B: Shared Database with Prefixes
1. Create staging tables with prefix: `staging_cafe_orders`, etc.
2. Update all queries in staging to use prefixed tables
3. Implement cleanup scripts for test data

### Step 8: Test Data Management

Create `scripts/setup-staging-data.js`:
```javascript
// Script to populate staging with test data
const setupStagingData = async () => {
    // Create test users
    // Create test appointments
    // Create test orders
    // etc.
};
```

## Implementation Checklist

- [ ] Create staging Netlify site
- [ ] Set up test Stripe account and get test keys
- [ ] Decide on database strategy (separate vs. shared)
- [ ] Create environment configuration files
- [ ] Update all Stripe integration points
- [ ] Update all API endpoints to be environment-aware
- [ ] Create deployment scripts
- [ ] Set up test data population scripts
- [ ] Update documentation
- [ ] Test all payment flows in staging

## Key Files to Update

1. **Frontend Files with Stripe**:
   - `/staff/cafe-pos.html`
   - `/customer/cafe-kiosk.html`
   - `/book-appointment-new.html`
   - `/shop.html`
   - `/signature-circle.html`

2. **Backend Functions**:
   - All files in `/netlify/functions/` that use Stripe
   - Payment intent creators
   - Checkout session handlers

3. **Configuration Files**:
   - `/cafe-stripe-public-key.js` - Make environment-aware
   - Create `/js/environment-config.js`

## Testing Strategy

1. **Payment Testing**:
   - Use Stripe test cards (4242 4242 4242 4242)
   - Test successful and failed payments
   - Test refunds and captures

2. **Database Testing**:
   - Ensure test data doesn't affect production
   - Test data cleanup procedures
   - Verify table isolation

3. **Integration Testing**:
   - Test all user flows
   - Verify email notifications work
   - Check third-party integrations

## Rollback Plan

If issues occur:
1. Production site remains unaffected
2. Simply point staging URL back to production
3. Clean up test data if using shared database
4. Document lessons learned

## Next Steps

1. **Get Stripe Test Keys**:
   - Log into Stripe Dashboard
   - Switch to test mode
   - Copy test publishable and secret keys

2. **Create Staging Site**:
   - Set up new Netlify site
   - Configure environment variables
   - Deploy initial version

3. **Implement Environment Detection**:
   - Add environment configuration
   - Update Stripe integrations
   - Test on staging site

This approach ensures complete isolation between production and staging while maintaining the ability to test all features safely.