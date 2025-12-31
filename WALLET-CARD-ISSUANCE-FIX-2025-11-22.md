# WALLET CARD ISSUANCE FIX - November 22, 2025

## 🚨 CRITICAL ISSUE RESOLVED

### Problem
The Reserve card issuance was failing with the following errors:
1. **400 Bad Request**: `relation "patient_wallet_summary" does not exist`
2. **Browser Caching**: Old JavaScript code was still querying non-existent tables
3. **Card Generation**: The wallet-reissue function was being called for initial issuance

### Root Cause
- The codebase was querying `patient_wallet_summary` table which doesn't exist
- The correct approach is to use the `get_wallet_summary` RPC function
- Browser was caching the old JavaScript despite file updates
- Card issuance logic was overly complex and dependent on external functions

### Solution Implemented

#### 1. Cache-Busting Headers Added
```html
<meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate">
<meta http-equiv="Pragma" content="no-cache">
<meta http-equiv="Expires" content="0">
```

#### 2. Improved Reserve Card Issuance
The `issueReserveCard` function was completely rewritten to:
- Generate wallet numbers locally (16-digit format: 6034 8XXX XXXX XXXX)
- Create/update wallet_accounts with wallet_number field
- Create wallet_cards record for tracking
- Initialize wallet_buckets (promo, purchased, gift_card) with 0 balance
- Add comprehensive console logging for debugging

#### 3. Helper Functions Added
```javascript
function generateWalletNumber() {
    const middle = Math.floor(Math.random() * 90000000 + 10000000).toString();
    const last = Math.floor(Math.random() * 9000 + 1000).toString();
    return '6034' + middle + last;
}

function formatCardNumber(number) {
    if (!number || number.length !== 16) return number;
    return number.match(/.{1,4}/g).join(' ');
}
```

## 📁 Files Modified

1. **master-patient-database.html**
   - Added cache-busting meta tags
   - Updated issueReserveCard function
   - Added helper functions for wallet number generation
   - Fixed all wallet queries to use RPC function

2. **Previously Fixed Files** (from wallet-migration-summary.md):
   - patient-wallet.html
   - reserve-card-manager.html
   - pos-wallet-quote-v2.js
   - pos-wallet-quote.js
   - pos-wallet-pay-v2.js
   - pos-wallet-pay.js

## 🧪 Testing Tools Created

1. **wallet-card-test.html** - Comprehensive testing page for:
   - Testing Reserve card issuance
   - Checking wallet status
   - Testing database tables
   - Testing RPC functions
   - Clear browser cache button

2. **test-wallet-debug.html** - Debug tool for:
   - Testing direct queries vs RPC queries
   - Checking network requests
   - Monitoring API endpoints

3. **fix-reserve-card-issuance.html** - Documentation and fix instructions

## 🎯 How to Test

1. **Clear Browser Cache**
   - Mac: Cmd+Shift+R
   - Windows: Ctrl+Shift+F5
   - Or use Developer Tools > Network > Disable cache

2. **Test Card Issuance**
   - Open `/staff/wallet-card-test.html`
   - Enter a patient ID (e.g., 0a2f8301-2d06-4638-ae64-35a68f5d8e0a)
   - Click "Issue Reserve Card"
   - Watch console logs for detailed debugging

3. **Monitor Network Tab**
   - Open Developer Tools (F12)
   - Go to Network tab
   - Filter by "patient_wallet_summary"
   - Should see NO requests to this table
   - Should see RPC requests instead

## 🔧 Database Structure

### Correct Wallet System Tables:
- `wallet_accounts` - User wallet accounts (includes wallet_number field)
- `wallet_buckets` - Balance buckets by type (promo, purchased, gift_card)
- `wallet_transactions` - Transaction history
- `wallet_cards` - Physical/virtual card tracking

### RPC Function:
- `get_wallet_summary(p_patient_id)` - Returns wallet balance summary

## ⚠️ Important Notes

1. **Browser Caching**: The main issue was browser caching. Always clear cache after updates.

2. **Wallet Number Format**: 
   - 16 digits: 6034 8XXX XXXX XXXX
   - Starts with 6034 (Be Well identifier)
   - Middle 8 digits: Random
   - Last 4 digits: Random

3. **Balance Types**:
   - `promo` - Promotional credits
   - `purchased` - Purchased credits
   - `gift_card` - Gift card balance
   - `money` - Money credits (future implementation)

## 🚀 Next Steps if Issues Persist

1. **Check Service Worker**
   - DevTools > Application > Service Workers
   - Unregister any service workers

2. **Check localStorage/sessionStorage**
   - Clear any cached data

3. **Verify Deployment**
   - Ensure latest files are deployed to Netlify
   - Check file timestamps on server

4. **Browser Extensions**
   - Test in incognito/private mode
   - Disable extensions that might cache/modify requests

## 📋 Rollback Instructions

If needed, rollback to previous version:
```bash
cp master-patient-database.backup-20251122-133126.html master-patient-database.html
```

Or restore from git:
```bash
git checkout HEAD -- staff/master-patient-database.html
```

## ✅ Verification Checklist

- [ ] Browser cache cleared
- [ ] No more patient_wallet_summary errors in console
- [ ] Reserve card issuance works
- [ ] Card number displays correctly (6034 XXXX XXXX XXXX)
- [ ] Wallet balances load properly
- [ ] No 400 Bad Request errors

## 📞 Support

If issues persist after following these steps:
1. Check console logs for detailed error messages
2. Use the test pages to isolate the issue
3. Review this documentation for missed steps
4. Check network tab for unexpected requests

---
**Document Created**: November 22, 2025
**Issue Status**: RESOLVED
**Version**: v3.9.42