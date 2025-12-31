# STAGING TEST PLAN - WALLET SECURITY VERIFICATION

## 🛡️ SAFETY CHECKLIST
- [ ] Using STAGING environment only
- [ ] Test wallets start with 603410000000000X
- [ ] NO real patient data involved
- [ ] NO production endpoints used
- [ ] All tests are READ-ONLY verification

## 📋 TEST SEQUENCE

### Setup Phase (SAFE)
1. **Insert test data to STAGING Supabase**
   - 7 test patients with fake emails
   - 7 test wallets with known PINs
   - Test balances ($0 to $80)

### Test Phase 1: Authentication Tests
```
Test 1: Valid PIN (6034100000000001, PIN: 1234)
- Expected: SUCCESS, get wallet details

Test 2: Wrong PIN (6034100000000002, PIN: 0000)  
- Expected: FAIL, generic error message

Test 3: Near-lockout (6034100000000003, already has 4 failures)
- Expected: FAIL, then LOCKED on 5th attempt

Test 4: Already locked (6034100000000004)
- Expected: FAIL with "temporarily locked" message

Test 5: Disabled wallet (6034100000000006)
- Expected: FAIL with "not active" message

Test 6: No PIN set (6034100000000007)
- Expected: FAIL, generic error
```

### Test Phase 2: Verify Security Features
- Check `wallet_auth_attempts` table for logs
- Verify `pin_retry_count` increments
- Confirm `locked_until` timestamps
- Validate error messages are generic

### Test Phase 3: Reset & Recovery
- Test PIN reset functionality
- Verify lockout clears after 30 minutes
- Confirm retry counter resets on success

## 🚫 WHAT WE WON'T DO
- NO testing on production wallets
- NO real money transactions
- NO modification of live data
- NO public announcement
- NO customer-facing activation

## ✅ SAFE TO PROCEED?
This plan only tests security features in an isolated staging environment.