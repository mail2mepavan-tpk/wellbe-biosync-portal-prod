# Wallet Load Error Fix

## Error
`Failed to get current balance: JSON object requested, multiple (or no) rows returned`

## Root Cause
The wallet_balances table has either:
1. No record for this wallet_id (most likely)
2. Multiple records for the same wallet_id (data integrity issue)

## Quick Fix
Instead of `.single()` which expects exactly 1 row, use `.maybeSingle()` which allows 0 or 1 row:

```javascript
// Change line 99 from:
.single();

// To:
.maybeSingle();
```

Then check if currentBalance is null and create a new balance record if needed:

```javascript
if (!currentBalance) {
  // Create initial balance record
  const { data: newBalance, error: createError } = await supabase
    .from('wallet_balances')
    .insert({
      wallet_id: walletId,
      promo_cents: 0,
      purchased_cents: 0,
      gift_card_shadow_cents: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    .select()
    .single();
    
  if (createError) {
    throw new Error(`Failed to create balance record: ${createError.message}`);
  }
  
  currentBalance = newBalance;
}
```

## Better Long-term Solution
The `get_or_create_wallet` RPC function should also create the wallet_balances record to ensure it always exists when a wallet is created.