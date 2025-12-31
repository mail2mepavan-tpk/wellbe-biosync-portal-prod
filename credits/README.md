# Be Well Credits System

A standalone internal credits system for Be Well LifeStyle Centers that acts like gift card balances.

## Overview

The Be Well Credits system is a **completely isolated module** designed to be integrated into the main infrastructure later. It provides:

- Customer credit balances (purchased and promotional)
- Credit purchase with Stripe integration
- Admin management interface
- Customer balance widget
- Transaction history and audit logs
- Transfer capabilities between users

## Architecture

### Database Schema

Located in `/supabase/migrations/001_credits.sql`:

- `profiles` - Minimal user profile mirror
- `credit_accounts` - User credit balances (purchased + promo)
- `credit_transactions` - Immutable transaction ledger
- `audit_credits` - Complete audit trail

### API Endpoints (Netlify Functions)

- `GET /credits-get` - Fetch user credit balance
- `POST /credits-adjust` - Admin credit adjustments
- `POST /credits-charge` - Charge credits for purchases
- `POST /credits-purchase-intent` - Create Stripe payment intent
- `POST /credits-stripe-webhook` - Handle Stripe webhooks

### Business Rules

1. **Credit Types**:
   - Purchased credits: From actual payments
   - Promotional credits: Bonuses, adjustments, gifts

2. **Usage Priority**:
   - Charges deduct from promotional credits first
   - Transfers can only use purchased credits

3. **Purchase Bonuses**:
   - $100-249: 10% bonus
   - $250-499: 15% bonus  
   - $500+: 20% bonus

4. **Transfer Limits**:
   - Maximum 3 transfers per month
   - Only purchased credits can be transferred

## Setup Instructions

### 1. Database Setup

Run the migration in Supabase:

```sql
-- Execute the contents of /supabase/migrations/001_credits.sql
```

### 2. Environment Variables

Add to `.env`:

```
VITE_SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_service_key
STRIPE_SECRET_KEY=your_stripe_secret
STRIPE_WEBHOOK_CREDITS_SECRET=your_webhook_secret
```

### 3. Stripe Webhook

Configure webhook endpoint in Stripe Dashboard:
- URL: `https://yourdomain.com/.netlify/functions/credits-stripe-webhook`
- Events: `payment_intent.succeeded`, `payment_intent.payment_failed`, `charge.refunded`

### 4. Deploy Functions

The Netlify Functions will automatically deploy when pushed to your repository.

## Usage

### Admin Interface

Access at `/credits/admin.html`:

- View all credit accounts and balances
- Search users by email
- Apply credit adjustments (add/remove)
- View transaction history
- Monitor system statistics

### Customer Widget

Include on any page:

```html
<!-- Include the widget script -->
<script src="/credits/credits-widget.js"></script>

<!-- Create a container -->
<div id="my-credits"></div>

<!-- Initialize the widget -->
<script>
BeWellCredits.init({
    supabaseUrl: 'YOUR_SUPABASE_URL',
    supabaseAnonKey: 'YOUR_SUPABASE_ANON_KEY',
    stripePublishableKey: 'YOUR_STRIPE_PK' // Optional for purchases
});

// Compact view
BeWellCredits.createWidget('my-credits', {
    style: 'compact'
});

// Or full view with transactions
BeWellCredits.createWidget('my-credits', {
    style: 'full',
    showTransactions: true,
    showPurchase: true
});
</script>
```

### API Usage

```javascript
// Get credit balance
const response = await fetch('/.netlify/functions/credits-get', {
    headers: {
        'Authorization': `Bearer ${userToken}`
    }
});

// Charge credits
const response = await fetch('/.netlify/functions/credits-charge', {
    method: 'POST',
    headers: {
        'Authorization': `Bearer ${userToken}`,
        'Content-Type': 'application/json'
    },
    body: JSON.stringify({
        amount_cents: 1000, // $10.00
        description: 'Cafe purchase',
        order_id: 'ORDER123'
    })
});
```

## Development

### Seed Data

For testing, you can add test users and credits:

```sql
-- Create test users (adjust IDs to match your auth.users)
INSERT INTO profiles (id, email) VALUES
    ('123e4567-e89b-12d3-a456-426614174000'::uuid, 'test1@example.com'),
    ('123e4567-e89b-12d3-a456-426614174001'::uuid, 'test2@example.com');

-- Add test credits using the stored procedure
SELECT apply_credit_tx(
    '123e4567-e89b-12d3-a456-426614174000'::uuid,
    'mint'::credit_tx_type,
    10000, -- $100.00
    'Test seed credits',
    'seed_test_1',
    null,
    null,
    'purchased'::credit_source_type
);
```

### Testing Webhooks

Use Stripe CLI for local testing:

```bash
stripe listen --forward-to localhost:8888/.netlify/functions/credits-stripe-webhook
```

## Security

- All functions require authentication (JWT Bearer token)
- Admin functions check for admin role
- Row Level Security (RLS) enabled on all tables
- Service role key only used for transaction function
- Idempotency keys prevent duplicate transactions

## Future Integration

When ready to integrate with the main system:

1. Move functions to main `/netlify/functions/` directory
2. Add credit balance display to user profiles
3. Integrate with checkout/POS systems
4. Add credits as payment method option
5. Create reporting dashboards

## Troubleshooting

### Credits not showing
- Check user is authenticated
- Verify Supabase connection
- Check browser console for errors

### Purchase not working
- Verify Stripe keys are configured
- Check webhook is receiving events
- Review audit_credits table for errors

### Admin access denied
- Ensure user has admin role in user_metadata
- Or email ends with @bewelllifestylecenters.com

## Support

For issues or questions about the credits system, check:
- Browser console for client errors
- Netlify function logs for API errors
- `audit_credits` table for transaction issues
- Stripe dashboard for payment issues