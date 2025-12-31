# Master Patient Database - Add/Remove Funds & Transaction History Fixes

## Overview
This document details the issues found and fixes needed for the Master Patient Database's Reserve funds management functionality.

## Files Identified

### 1. Main Files
- **Master Patient Database**: `/staff/master-patient-database.html` (537KB)
- **Patient Wallet Management**: `/staff/patient-wallet.html` (Complete working implementation)
- **API Endpoints**:
  - `/netlify/functions/reserve-adjust.js` - Handles add/remove funds
  - `/netlify/functions/reserve-history.js` - Handles transaction history
  - `/netlify/functions/reserve-balance.js` - Gets current balances

### 2. Issues Found

#### A. Add Funds Button Not Working
- **Location**: Line ~10656 in master-patient-database.html
- **Problem**: Missing required fields in API request (`direction`, `type`, `source`)
- **Current Code**: Only sends `bucket`, `amount_cents`, `reason`
- **Required Fields**: `direction: 'credit'`, `type`, `source`

#### B. Remove Funds Button Not Working
- **Location**: Line ~10695 in master-patient-database.html
- **Problem**: 
  - Missing required `direction` field
  - Incorrectly using negative amount instead of `direction: 'debit'`
- **Fix**: Use `direction: 'debit'` with positive amount

#### C. Transaction History Not Displayed
- **Problem**: No transaction history display functionality in master-patient-database.html
- **Solution**: Need to add a modal and function to display transaction history

## Fixes Required

### 1. Update Add Funds Form Handler
Replace the form submission handler with corrected version that includes all required fields:
```javascript
body: JSON.stringify({
    patient_id: patientId,
    direction: 'credit', // REQUIRED
    bucket: fundType,
    amount_cents: Math.round(amount * 100),
    reason: reason,
    type: 'staff_load', // REQUIRED
    source: 'MPD' // REQUIRED
})
```

### 2. Update Remove Funds Form Handler
Replace with corrected version:
```javascript
body: JSON.stringify({
    patient_id: patientId,
    direction: 'debit', // REQUIRED - use debit not negative amount
    bucket: fundType,
    amount_cents: Math.round(amount * 100), // Keep positive
    reason: reason,
    type: 'staff_adjustment',
    source: 'MPD'
})
```

### 3. Add Transaction History Display
- Add new function `showReserveTransactionHistory(patientId)`
- Add modal HTML for displaying transactions
- Add button in patient row to view history
- Fetch from `/netlify/functions/reserve-history?patient_id={id}`

### 4. Refresh Balances After Operations
- Implement `loadPatientData(patientId)` to refresh the display
- Update the patient row to show new balance after add/remove operations

## Implementation Guide

1. **Backup Current File**: 
   ```bash
   cp staff/master-patient-database.html staff/master-patient-database.backup-$(date +%Y%m%d-%H%M%S).html
   ```

2. **Apply Fixes**: Use the fixes from `/fix-master-patient-database-funds.js`

3. **Test All Functions**:
   - Add funds (promo)
   - Add funds (purchased)  
   - Remove funds from each bucket type
   - View transaction history
   - Verify balance updates immediately

4. **Verify API Responses**: Check browser console for any errors

## Reference Implementation
The `/staff/patient-wallet.html` file contains a complete working implementation of wallet management that can be used as a reference. Key features:
- Patient search and selection
- Real-time balance display
- Add/Remove funds with proper API calls
- Complete transaction history table
- Reserve card management

## API Endpoint Details

### reserve-adjust
- **Method**: POST
- **Required Fields**:
  - `patient_id` or `wallet_id`
  - `direction`: 'credit' or 'debit'
  - `bucket`: 'promo', 'purchased', 'gift_card', or 'money'
  - `amount_cents`: positive integer
  - `reason`: string description
  - `type`: transaction type
  - `source`: source identifier

### reserve-history
- **Method**: GET or POST
- **Parameters**:
  - `patient_id` or `wallet_id`
  - `limit` (optional, default 50)
  - `offset` (optional, default 0)
- **Returns**: Array of transaction objects with formatted amounts and dates

## Next Steps
1. Apply the fixes to master-patient-database.html
2. Test thoroughly with different scenarios
3. Monitor browser console for any errors
4. Consider adding pagination to transaction history for patients with many transactions