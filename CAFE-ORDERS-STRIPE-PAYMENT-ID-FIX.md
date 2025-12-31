# Cafe Orders Database Schema Issue - Missing stripe_payment_id Column

## Issue Summary
The payment system for cafe orders is failing because the `cafe-pos-pay.js` function is trying to update a `stripe_payment_id` column that doesn't exist in the `cafe_orders` table.

## Root Cause Analysis

### Current Database Schema
The `cafe_orders` table was created with the following payment-related columns:
- `payment_status` (TEXT) - tracks payment status: 'unpaid', 'authorized', 'paid', 'refunded'
- `halo_payment_id` (TEXT) - originally intended for Halo payment integration

### Missing Column
The `stripe_payment_id` column is missing but required by:
- `/netlify/functions/cafe-pos-pay.js` (line 125)

### Files Analyzed
1. **Schema Definition**: `/sql/cafe-system-schema.sql`
   - Shows original table structure with `halo_payment_id` but no `stripe_payment_id`
   
2. **Payment Function**: `/netlify/functions/cafe-pos-pay.js`
   - Attempts to update `stripe_payment_id` field that doesn't exist
   - Causes payment processing to fail
   
3. **Related Functions**: Other cafe functions work correctly
   - `cafe-orders-list.js` - reads existing fields correctly
   - `cafe-pos-order-status.js` - updates status without payment ID issues

## Solution Implemented

### SQL Migration Script
Created: `/sql/add-stripe-payment-id-to-cafe-orders.sql`

This script:
1. Safely adds the `stripe_payment_id` column if it doesn't exist
2. Creates an index for performance
3. Includes optional migration from `halo_payment_id` if needed
4. Provides verification queries

### Migration Details
```sql
-- Add the missing column
ALTER TABLE cafe_orders ADD COLUMN stripe_payment_id TEXT;

-- Create index for performance
CREATE INDEX idx_cafe_orders_stripe_payment_id 
ON cafe_orders(stripe_payment_id) 
WHERE stripe_payment_id IS NOT NULL;
```

## Next Steps

### 1. Apply the Migration
Run the SQL migration script in your Supabase database:
```bash
# Execute the migration
psql -d your_database < sql/add-stripe-payment-id-to-cafe-orders.sql
```

### 2. Verify the Fix
Test the payment flow:
1. Create a test cafe order
2. Process payment through `cafe-pos-pay.js`
3. Confirm the `stripe_payment_id` is properly stored

### 3. Consider Data Migration (Optional)
If you have existing orders with `halo_payment_id` values that should be preserved:
```sql
UPDATE cafe_orders 
SET stripe_payment_id = halo_payment_id 
WHERE halo_payment_id IS NOT NULL AND stripe_payment_id IS NULL;
```

## Current Table Structure After Fix

```sql
-- cafe_orders table (payment-related columns)
id                  UUID PRIMARY KEY
payment_status      TEXT CHECK (payment_status IN ('unpaid', 'authorized', 'paid', 'refunded'))
halo_payment_id     TEXT           -- Original/legacy payment ID
stripe_payment_id   TEXT           -- NEW: Stripe payment ID
total_cents         INTEGER        -- Order total for payment processing
```

## Affected Files
- ✅ `/sql/cafe-system-schema.sql` - Original schema (reference only)
- ✅ `/sql/add-stripe-payment-id-to-cafe-orders.sql` - **NEW MIGRATION SCRIPT**
- ✅ `/netlify/functions/cafe-pos-pay.js` - Will work after migration
- ✅ `/netlify/functions/cafe-orders-list.js` - Already working correctly

## Technical Notes
- The migration is safe and non-destructive
- Existing orders will not be affected
- The `halo_payment_id` column is preserved for backward compatibility
- New orders will use `stripe_payment_id` for Stripe integration