# Wallet Authentication Fix - Deployment Guide
Date: December 8, 2025

## 🚨 Problem Summary
The Reserve payment was failing with a 500 error because:
1. `wallet-auth.js` was incorrectly querying `patient_wallet_summary` view with `.eq('wallet_id', normalizedWallet)`
2. `wallet_id` in the view is a UUID, not the wallet number (16-digit card number)
3. The view didn't include the `wallet_number` column from `wallet_accounts`
4. Security columns were missing from `wallet_accounts` table
5. PIN errors were showing generic messages instead of helpful feedback

## ✅ Fixes Applied

### 1. **Updated wallet-auth.js** 
- Fixed to query `wallet_accounts` table directly by `wallet_number`
- Added proper logging for debugging
- Improved error messages for wrong PINs

**File:** `/netlify/functions/wallet-auth.js`

### 2. **Updated patient_wallet_summary View**
- Added `wallet_number` and `wallet_status` columns from `wallet_accounts`

**File:** `/sql/patient-wallet-summary-view.sql`

### 3. **Created Security Migration**
- Added security columns to `wallet_accounts`:
  - `pin_retry_count` - tracks failed attempts
  - `locked_until` - temporary lockout timestamp
  - `last_auth_at` - last successful auth
- Created `wallet_auth_attempts` table for audit logging

**File:** `/sql/add-wallet-security-columns.sql`

### 4. **Created Test Suite**
- Comprehensive test page to verify all fixes

**File:** `/test-wallet-auth-fix.html`

## 📋 Deployment Steps

### Step 1: Run Database Migrations
Execute these SQL scripts in Supabase SQL Editor in order:

1. **Add security columns:**
```sql
-- Run the contents of /sql/add-wallet-security-columns.sql
```

2. **Update the view:**
```sql
-- Run the contents of /sql/patient-wallet-summary-view.sql
```

### Step 2: Deploy Function Updates
The `wallet-auth.js` function will be automatically deployed when you push to Netlify.

### Step 3: Verify the Fix
1. Open `/test-wallet-auth-fix.html` in a browser
2. Click "Check Tables" to verify security columns exist
3. Click "Check Patient Wallet Summary View" to verify wallet_number is included
4. Test authentication with Silvio's card:
   - Card: `6034710000008918`
   - Correct PIN: `1234`
   - Wrong PIN: Any other number

### Step 4: Test Reserve Payment
1. Navigate to any Reserve payment page
2. Enter card number and PIN
3. Verify it works without 500 errors
4. Test wrong PIN shows "Wrong PIN. Please try again." message

## 🔍 How the Fix Works

### Authentication Flow:
1. User enters wallet number (16-digit card) and PIN
2. `wallet-auth.js` normalizes the card number (removes spaces/dashes)
3. Queries `wallet_accounts` table by `wallet_number` (not UUID)
4. Validates PIN using bcrypt
5. Tracks retry attempts and locks after 5 failures
6. Returns success with patient_id and wallet_id

### Quote/Payment Flow:
1. `pos-wallet-quote-v2.js` calls `wallet-auth` to verify credentials
2. Uses returned `patient_id` to look up balances
3. Calculates how much wallet can cover
4. Returns quote with breakdown

## 🛡️ Security Improvements
- PIN retry tracking prevents brute force attacks
- 30-minute lockout after 5 failed attempts
- All auth attempts are logged for audit trail
- Better error messages without revealing sensitive info
- Proper indexes for performance

## 📝 Testing Checklist
- [ ] Security columns added to wallet_accounts
- [ ] patient_wallet_summary view includes wallet_number
- [ ] Silvio's test card authenticates with PIN 1234
- [ ] Wrong PIN shows "Wrong PIN. Please try again."
- [ ] After 5 wrong PINs, card is locked for 30 minutes
- [ ] Reserve payment quote works without 500 error
- [ ] Reserve payment processes successfully

## 🚀 Production Notes
- The hardcoded Silvio card is for testing only
- In production, all wallets should have proper PIN hashes
- Monitor `wallet_auth_attempts` table for suspicious activity
- Consider adding rate limiting at the API gateway level
- Review lockout duration (30 minutes) based on usage patterns