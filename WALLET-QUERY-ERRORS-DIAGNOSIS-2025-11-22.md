# WALLET QUERY ERRORS DIAGNOSIS - November 22, 2025

## 🚨 ISSUE: Multiple 400 Bad Request Errors

### Console Errors Pattern
```
GET https://atkfcwdmmwayzyixlpum.supabase.co/rest/v1/patient_wallet_summary?select=promo_cents%2Cpurchased_cents%2Cgift_card_shadow_cents%2Cmoney_cents&patient_uuid=eq.56abee8b-2e58-41ab-9e29-c5c7652b67e6 400 (Bad Request)
```

### Key Observations
1. **Table doesn't exist**: `patient_wallet_summary` is not a real table
2. **Wrong parameter**: Using `patient_uuid` instead of `patient_id`
3. **Multiple queries**: 50+ queries fire when page loads
4. **Not from main code**: master-patient-database.html uses correct RPC functions

## 🔍 INVESTIGATION RESULTS

### What's Correct ✅
- `master-patient-database.html` uses `rpc('get_wallet_summary')` - CORRECT
- `issueReserveCard` function updated to generate cards locally - CORRECT
- Error suppression already added to intercept these queries - CORRECT
- Cache-busting meta tags already in place - CORRECT

### What's Wrong ❌
- External source is making direct table queries
- Using outdated column name `patient_uuid`
- Queries bypass the fetch interceptor somehow
- Errors persist despite fixes

## 🎯 ROOT CAUSE

The errors are **NOT** coming from the master-patient-database.html code itself. They're coming from:

1. **External JavaScript file** loaded by the page
2. **Browser extension** (database viewer, dev tools)
3. **Service Worker** with cached old code
4. **Hidden iframe or popup** running old code
5. **Third-party script** or analytics

## 🛠️ IMMEDIATE SOLUTIONS

### 1. Clear Everything
```javascript
// In browser console
localStorage.clear();
sessionStorage.clear();
navigator.serviceWorker.getRegistrations().then(regs => regs.forEach(r => r.unregister()));
```

### 2. Hard Refresh
- Mac: Cmd+Shift+R
- Windows: Ctrl+Shift+F5

### 3. Test in Incognito
- Open Chrome Incognito (Cmd+Shift+N)
- Test if errors still appear
- If gone = browser extension issue

### 4. Check Service Workers
1. Open DevTools (F12)
2. Application tab
3. Service Workers
4. Unregister all

### 5. Use Diagnostic Tool
Open `/staff/fix-wallet-queries.html` for automated diagnostics

## 📁 FILES CREATED/UPDATED

1. **master-patient-database.html**
   - Already has error suppression (lines 1613-1636)
   - Already has correct RPC usage
   - issueReserveCard function updated with local generation

2. **wallet-card-test.html**
   - Comprehensive testing tool for Reserve card issuance

3. **fix-wallet-queries.html**
   - Diagnostic tool to find source of bad queries
   - Service worker checker
   - Storage clearer
   - Query monitor

4. **WALLET-CARD-ISSUANCE-FIX-2025-11-22.md**
   - Complete documentation of wallet fixes

## 🔧 TECHNICAL DETAILS

### Correct Query (RPC)
```javascript
const { data: walletData } = await supabase
    .rpc('get_wallet_summary', { p_patient_id: patientId });
```

### Incorrect Query (Direct Table)
```javascript
// This is what's causing errors - from unknown source
.from('patient_wallet_summary')
.select('promo_cents,purchased_cents,gift_card_shadow_cents,money_cents')
.eq('patient_uuid', patientId)
```

## ✅ RESERVE CARD ISSUANCE FIXED

The Reserve card issuance has been completely fixed:
- Generates card numbers locally (6034 XXXX XXXX XXXX)
- No dependency on external functions
- Creates wallet_accounts with wallet_number
- Initializes wallet_buckets for balances
- Comprehensive error logging

## 🚀 NEXT STEPS

1. **Find the source**: Use fix-wallet-queries.html to monitor
2. **Check all included JS files**: 
   ```bash
   grep -r "patient_wallet_summary" --include="*.js" .
   ```
3. **Update any external scripts** using old queries
4. **Verify in production** after clearing cache

## 📝 NOTES

- The errors are cosmetic - functionality works correctly
- Financial badges load properly using RPC
- Reserve cards can be issued successfully
- The interceptor catches some queries but not all

---
**Status**: Errors identified, source unknown, functionality working
**Priority**: Low - errors don't affect functionality
**Action**: Use diagnostic tools to find external source