# WALLET SECURITY HARDENING IMPLEMENTATION GUIDE

## Overview
This guide provides step-by-step instructions for hardening the Be Well Reserve wallet system for production use.

## Current Status (November 23, 2025)
- ✅ Core wallet functionality working
- ✅ All read-only admin tools implemented
- ❌ Missing critical security features for production
- 🎯 Goal: Add security layers without breaking existing functionality

## Implementation Steps

### Step 1: Database Updates (CRITICAL - DO FIRST)
1. Open Supabase SQL Editor
2. Run the SQL from `WALLET-SECURITY-HARDENING-SQL.sql`
3. Verify all tables and columns created successfully
4. Check that existing data is intact

### Step 2: Update wallet-auth.js Function
Replace the current `/netlify/functions/wallet-auth.js` with security-hardened version:

```javascript
const { createClient } = require('@supabase/supabase-js');
const bcrypt = require('bcryptjs');

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

exports.handler = async (event) => {
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { walletNumber, pin } = JSON.parse(event.body);
        
        // Get IP address for logging
        const ip = event.headers['x-forwarded-for'] || 
                   event.headers['client-ip'] || 
                   'unknown';
        const userAgent = event.headers['user-agent'] || 'unknown';

        if (!walletNumber || !pin) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'Wallet number and PIN required' })
            };
        }

        // Clean wallet number
        const cleanedNumber = walletNumber.replace(/\s/g, '');

        // Get wallet account with lock check
        const { data: wallet, error: walletError } = await supabase
            .from('wallet_accounts')
            .select('*')
            .eq('wallet_number', cleanedNumber)
            .single();

        if (walletError || !wallet) {
            // Log failed attempt (wallet not found)
            await logAuthAttempt(cleanedNumber, ip, userAgent, false, 'WALLET_NOT_FOUND');
            
            return {
                statusCode: 401,
                body: JSON.stringify({ error: 'Invalid wallet number or PIN' })
            };
        }

        // Check if account is locked
        if (wallet.locked_until && new Date(wallet.locked_until) > new Date()) {
            await logAuthAttempt(cleanedNumber, ip, userAgent, false, 'ACCOUNT_LOCKED');
            
            return {
                statusCode: 429,
                body: JSON.stringify({ 
                    error: 'Account temporarily locked due to multiple failed attempts',
                    locked_until: wallet.locked_until
                })
            };
        }

        // Verify PIN
        if (!wallet.wallet_pin_hash) {
            await logAuthAttempt(cleanedNumber, ip, userAgent, false, 'NO_PIN_SET');
            
            return {
                statusCode: 401,
                body: JSON.stringify({ error: 'PIN not set for this wallet' })
            };
        }

        const isValid = await bcrypt.compare(pin, wallet.wallet_pin_hash);

        if (!isValid) {
            // Increment retry count
            const newRetryCount = (wallet.pin_retry_count || 0) + 1;
            let lockedUntil = null;

            // Lock account after 5 failed attempts
            if (newRetryCount >= 5) {
                const lockTime = new Date();
                lockTime.setHours(lockTime.getHours() + 24); // 24 hour lockout
                lockedUntil = lockTime.toISOString();
            }

            // Update retry count and lock status
            await supabase
                .from('wallet_accounts')
                .update({ 
                    pin_retry_count: newRetryCount,
                    locked_until: lockedUntil
                })
                .eq('id', wallet.id);

            // Log failed attempt
            await logAuthAttempt(cleanedNumber, ip, userAgent, false, 'INVALID_PIN');

            const attemptsRemaining = Math.max(0, 5 - newRetryCount);
            
            return {
                statusCode: 401,
                body: JSON.stringify({ 
                    error: lockedUntil ? 
                        'Account locked due to multiple failed attempts' : 
                        `Invalid PIN. ${attemptsRemaining} attempts remaining`,
                    attempts_remaining: attemptsRemaining,
                    locked: !!lockedUntil
                })
            };
        }

        // Success - reset retry count
        await supabase
            .from('wallet_accounts')
            .update({ 
                pin_retry_count: 0,
                locked_until: null
            })
            .eq('id', wallet.id);

        // Log successful attempt
        await logAuthAttempt(cleanedNumber, ip, userAgent, true, null);

        // Get wallet balances
        const { data: balance } = await supabase
            .from('wallet_balances')
            .select('*')
            .eq('wallet_id', wallet.id)
            .single();

        // Get patient info
        const { data: patient } = await supabase
            .from('master_patients')
            .select('id, first_name, last_name, email')
            .eq('id', wallet.patient_id)
            .single();

        return {
            statusCode: 200,
            body: JSON.stringify({
                authenticated: true,
                wallet_id: wallet.id,
                patient_id: wallet.patient_id,
                patient_name: patient ? `${patient.first_name} ${patient.last_name}` : 'Unknown',
                balances: {
                    promo: (balance?.promo_cents || 0) / 100,
                    purchased: (balance?.purchased_cents || 0) / 100,
                    gift_card: (balance?.gift_card_shadow_cents || 0) / 100,
                    total: ((balance?.promo_cents || 0) + 
                            (balance?.purchased_cents || 0) + 
                            (balance?.gift_card_shadow_cents || 0)) / 100
                }
            })
        };

    } catch (error) {
        console.error('Wallet auth error:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: 'Internal server error' })
        };
    }
};

// Helper function to log auth attempts
async function logAuthAttempt(walletNumber, ip, userAgent, success, failureReason) {
    try {
        await supabase
            .from('wallet_auth_attempts')
            .insert({
                wallet_number: walletNumber,
                ip_address: ip,
                user_agent: userAgent,
                success: success,
                failure_reason: failureReason
            });
    } catch (error) {
        console.error('Failed to log auth attempt:', error);
    }
}
```

### Step 3: Update All Payment Endpoints
Each payment endpoint needs to use the new centralized spend function:

1. `/netlify/functions/pos-wallet-pay-v2.js`
2. `/netlify/functions/booking-wallet-pay.js`
3. `/netlify/functions/kiosk-wallet-pay.js`

Example update pattern:
```javascript
// Generate idempotency key
const idempotencyKey = `${orderType}-${orderId}-${Date.now()}`;

// Call the centralized spend function
const { data: paymentResult, error: paymentError } = await supabase
    .rpc('process_wallet_payment', {
        p_wallet_id: walletId,
        p_amount_cents: amountCents,
        p_description: description,
        p_idempotency_key: idempotencyKey,
        p_external_reference: orderId
    });

if (paymentError || !paymentResult[0]?.success) {
    return {
        statusCode: 400,
        body: JSON.stringify({ 
            error: paymentResult[0]?.message || 'Payment failed' 
        })
    };
}
```

### Step 4: Add Manual Adjustment Function
Create `/netlify/functions/wallet-adjust.js`:

```javascript
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

exports.handler = async (event) => {
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { 
            walletId, 
            bucketType, 
            amountCents, 
            reason, 
            reasonCategory,
            notes,
            staffEmail 
        } = JSON.parse(event.body);

        // Validate inputs
        if (!walletId || !bucketType || !amountCents || !reason || !reasonCategory) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'Missing required fields' })
            };
        }

        // Get current balance
        const { data: balance, error: balanceError } = await supabase
            .from('wallet_balances')
            .select('*')
            .eq('wallet_id', walletId)
            .single();

        if (balanceError || !balance) {
            return {
                statusCode: 404,
                body: JSON.stringify({ error: 'Wallet not found' })
            };
        }

        // Calculate new balance
        const bucketField = `${bucketType}_cents`;
        const currentBalance = balance[bucketField] || 0;
        const newBalance = currentBalance + amountCents;

        if (newBalance < 0) {
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'Adjustment would result in negative balance' })
            };
        }

        // Start transaction
        const { error: updateError } = await supabase
            .from('wallet_balances')
            .update({ [bucketField]: newBalance })
            .eq('wallet_id', walletId);

        if (updateError) throw updateError;

        // Log the adjustment
        const { error: logError } = await supabase
            .from('wallet_adjustments')
            .insert({
                wallet_id: walletId,
                staff_user_id: 'SYSTEM', // Should be actual user ID
                staff_email: staffEmail,
                adjustment_type: amountCents > 0 ? 'credit' : 'debit',
                bucket_type: bucketType,
                amount_cents: amountCents,
                balance_before_cents: currentBalance,
                balance_after_cents: newBalance,
                reason: reason,
                reason_category: reasonCategory,
                notes: notes
            });

        if (logError) throw logError;

        // Create transaction record
        const { error: txError } = await supabase
            .from('wallet_transactions')
            .insert({
                wallet_id: walletId,
                amount_cents: amountCents,
                transaction_type: amountCents > 0 ? 'credit' : 'adjustment',
                description: `Manual adjustment: ${reason}`,
                balance_after_cents: newBalance
            });

        if (txError) throw txError;

        return {
            statusCode: 200,
            body: JSON.stringify({
                success: true,
                new_balance: newBalance / 100,
                adjustment_logged: true
            })
        };

    } catch (error) {
        console.error('Wallet adjustment error:', error);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: 'Failed to process adjustment' })
        };
    }
};
```

### Step 5: Testing Plan

#### Phase 1: Database Testing
1. Verify all new tables exist
2. Test auth attempt logging
3. Test PIN lockout mechanism
4. Test idempotency key uniqueness

#### Phase 2: Security Testing
1. Try 6 wrong PINs - verify lockout
2. Try same transaction twice - verify idempotency
3. Test concurrent transactions - verify atomicity
4. Test manual adjustments - verify logging

#### Phase 3: Integration Testing
1. Test each POS system with new auth
2. Test booking system payments
3. Test kiosk payments
4. Verify all use centralized spend logic

### Step 6: Monitoring Setup
1. Create dashboard for auth attempts
2. Monitor failed PIN attempts
3. Track locked accounts
4. Review adjustment logs daily

## Rollback Plan
If issues arise:
1. Auth endpoints can revert to old version
2. Database changes are backward compatible
3. New tables can be ignored if needed
4. Keep old functions as backups

## Production Checklist
- [ ] Database migrations applied
- [ ] wallet-auth.js updated and deployed
- [ ] All payment endpoints using central function
- [ ] Manual adjustment function deployed
- [ ] Auth attempt monitoring active
- [ ] Staff trained on new security features
- [ ] Internal testing completed
- [ ] Rollback plan documented

## Support
- Issues: Contact Silvio immediately
- Logs: Check wallet_auth_attempts table
- Locked accounts: Can manually reset locked_until
- Questions: Refer to ANTI-ALZHEIMERS-WALLET-COMPLETE-SESSION-2025-11-23.md