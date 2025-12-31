# Wallet Orchestrator System

## Overview

The Wallet Orchestrator is a **completely isolated system** that provides a unified view and payment orchestration across Be Well's multiple payment systems (Gift Cards, Credits, Affiliate Rewards) without modifying any existing infrastructure.

## Architecture

```
┌─────────────────┐
│  POS/Front End  │
└────────┬────────┘
         │
    ┌────▼────────┐
    │ Orchestrator │  ← Isolated service layer
    └────┬────────┘
         │ Read-only API calls
    ┌────┴────┬──────────┬─────────┐
    ▼         ▼          ▼         ▼
┌─────────┐┌────────┐┌────────┐┌────────┐
│Gift Card││Credits ││Affiliate││External│
│ System  ││System  ││System  ││Payment │
└─────────┘└────────┘└────────┘└────────┘
```

## Key Principles

1. **Complete Isolation** - No foreign keys or direct database connections to existing systems
2. **Read-Only Integration** - Only reads from existing systems, never writes
3. **Feature Flags** - Everything starts disabled and can be enabled gradually
4. **Idempotency** - All operations are idempotent with transaction keys
5. **Compensation** - Failed partial payments are automatically rolled back

## Database Schema

Located in `/orchestrator/migrations/001_orchestrator_tables.sql`

### Tables:
- `wallet_cache` - Balance aggregation cache (60 second TTL)
- `wallet_transactions` - Complete audit trail
- `wallet_features` - Feature flags (all disabled by default)
- `wallet_spend_order` - Configurable payment source ordering
- `wallet_preferences` - User opt-in settings
- `wallet_qr_tokens` - Secure QR token management
- `wallet_metrics` - Performance monitoring

## API Endpoints

### 1. Get Unified Balance
```
GET /.netlify/functions/wallet-balance?user_id={id}

Response:
{
  "gift_card": 5000,
  "credits_purchased": 10000,
  "credits_promo": 2000,
  "affiliate_rewards": 1000,
  "total": 18000,
  "cached": true,
  "last_updated": "2025-11-03T12:00:00Z"
}
```

### 2. Process Unified Payment
```
POST /.netlify/functions/wallet-pay

Body:
{
  "user_id": "xxx",
  "amount_cents": 5000,
  "order_id": "ORDER123",
  "description": "Cafe purchase",
  "idempotency_key": "unique-key"
}

Response:
{
  "success": true,
  "transaction_id": "xxx",
  "payment_parts": [
    {"type": "promo_credits", "amount": 2000, "status": "success"},
    {"type": "purchased_credits", "amount": 3000, "status": "success"}
  ],
  "remaining_amount": 0
}
```

### 3. Generate QR Token
```
POST /.netlify/functions/wallet-qr-generate

Body:
{
  "intent": "balance|pay|transfer",
  "metadata": {}
}
```

### 4. Scan QR Token
```
POST /.netlify/functions/wallet-qr-scan

Body:
{
  "qr_data": "{...}",
  "scanner_id": "staff-id"
}
```

## Feature Flags

All features start **DISABLED**:

- `SHOW_UNIFIED_BALANCE` - Display unified wallet balance
- `ALLOW_UNIFIED_PAYMENT` - Enable unified payment processing
- `ENABLE_QR_WALLET` - Enable QR code features
- `ENABLE_CONVERSIONS` - Allow gift card → credits conversion
- `ENABLE_FAMILY_SHARING` - Enable family wallet sharing

## Spend Order

Default order (configurable in admin):

1. **Promotional Credits** (expire first, cost least)
2. **Purchased Credits** 
3. **Gift Card Balance**
4. **External Payment** (Stripe/card)

## Security

- JWT-based QR codes with short expiration (90s for payments, 3m for balance)
- Row Level Security on all tables
- Service role key only for orchestration operations
- Complete audit trail of all operations

## Installation

1. **Run SQL Migration**
   ```sql
   -- Execute contents of /orchestrator/migrations/001_orchestrator_tables.sql
   ```

2. **Environment Variables**
   ```
   WALLET_JWT_SECRET=your-secret-key
   ```

3. **Deploy Functions**
   - Functions automatically deploy with `git push`

4. **Access Admin**
   - https://yoursite.com/orchestrator/admin/

## Testing

1. **Enable Features** - Start with read-only balance display
2. **Test with Staff** - Use staff accounts first
3. **Monitor Metrics** - Check admin dashboard for errors
4. **Gradual Rollout** - Enable features one at a time

## Rollback

To completely disable/remove:

1. Set all feature flags to `false`
2. Delete `/orchestrator/` directory
3. Remove `wallet-*` functions
4. Drop orchestrator tables (optional)

System returns to exact original state with zero impact.

## Integration Points

The orchestrator currently has placeholder integrations for:
- Gift card balance (needs user ID mapping)
- Credits balance (fully integrated)
- Affiliate rewards (needs signature circle mapping)

These mappings can be added without modifying the orchestrator architecture.