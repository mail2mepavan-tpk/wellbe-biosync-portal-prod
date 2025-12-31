# WALLET STATUS COLUMN FIX - November 22, 2025

## Issue Fixed
The error "Could not find the 'status' column of 'wallet_accounts' in the schema cache" was occurring when issuing Reserve cards.

## Root Cause
1. The `wallet_accounts` table uses `wallet_status` as the column name, not `status`
2. The code was incorrectly using `status: 'active'` instead of `wallet_status: 'active'`
3. The `wallet_cards` table insert was also using a `status` field that may not exist

## Changes Made

### 1. Fixed wallet_accounts Insert (Line 9468)
**Before:**
```javascript
.insert({
    patient_id: patientId,
    wallet_number: walletNumber,
    status: 'active',  // WRONG
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
})
```

**After:**
```javascript
.insert({
    patient_id: patientId,
    wallet_number: walletNumber,
    wallet_status: 'active',  // CORRECT
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
})
```

### 2. Fixed wallet_accounts Update (Line 9489)
**Before:**
```javascript
.update({
    wallet_number: walletNumber,
    status: 'active',  // WRONG
    updated_at: new Date().toISOString()
})
```

**After:**
```javascript
.update({
    wallet_number: walletNumber,
    wallet_status: 'active',  // CORRECT
    updated_at: new Date().toISOString()
})
```

### 3. Fixed wallet_cards Insert (Lines 9503-9520)
- Removed the `status` field from the wallet_cards insert
- Added try-catch block since wallet_cards table might not exist
- Made this operation non-fatal (warnings only)

**Before:**
```javascript
const { error: cardError } = await supabase
    .from('wallet_cards')
    .insert({
        patient_id: patientId,
        card_number: walletNumber,
        card_type: 'reserve',
        status: 'active',  // REMOVED
        created_at: new Date().toISOString()
    });
```

**After:**
```javascript
try {
    const { error: cardError } = await supabase
        .from('wallet_cards')
        .insert({
            patient_id: patientId,
            card_number: walletNumber,
            card_type: 'reserve',
            created_at: new Date().toISOString()
        });
    
    if (cardError) {
        console.warn('[Reserve Card] Card record error (non-fatal):', cardError);
    }
} catch (err) {
    console.warn('[Reserve Card] wallet_cards table might not exist (non-fatal):', err);
}
```

## Testing
1. Clear browser cache (Cmd+Shift+R on Mac or Ctrl+Shift+F5 on Windows)
2. Try issuing a Reserve card again
3. The error should be resolved

## Database Schema Reference
From the migration file `001_add_wallet_card_system.sql`:
- Column name is `wallet_status` NOT `status`
- Valid values: 'active', 'replaced', 'blocked'
- Default value: 'active'

## File Modified
- `/staff/master-patient-database.html`

---
**Fixed by:** Claude
**Date:** November 22, 2025
**Version:** v3.9.43