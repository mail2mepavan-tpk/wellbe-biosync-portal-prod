# ANTI-ALZHEIMER'S: STRIPE TERMINAL FIX COMPLETE - December 9, 2025

## 🚨 CRITICAL MEMORY: Terminal Reader Connection Issues RESOLVED

### 📍 WHAT HAPPENED TODAY

**Initial Problem**: 
- Birmingham front desk reader worked ✅
- Birmingham cafe reader failed ❌
- UWM reader failed with "undefined is not an object" ❌
- Manual card entry worked ✅

**Root Cause**: Multiple Stripe accounts with mismatched configurations causing:
1. Wrong API keys between locations
2. Terminal location ID mismatches
3. Readers registered in different accounts than code expected
4. Environment variable limits hit

### 🔧 THE BREAKING CHANGES (WHAT NOT TO DO)

1. **Multiple Stripe Accounts Disaster**
   - Had Birmingham, Berkley, UWM using different Stripe accounts
   - Frontend/backend key mismatches
   - Readers couldn't authenticate

2. **Terminal Location ID Chaos**
   - Code used: `tml_NQoAr6ZQJqXGLK` (didn't exist)
   - Readers actually at: `tml_Ec1ew5JmBCOox5` (Birmingham)
   - UWM at: `tml_GQyQdQAFhMZZ0y` (after re-registration)

3. **Environment Variable Explosion**
   - Hit AWS Lambda 4KB limit
   - Had to remove STRIPE_SECRET_KEY_CAFE, STRIPE_SECRET_KEY_UWM
   - System partially broken

4. **Too Many Changes**
   - Changed terminal discovery logic
   - Modified connection token generation
   - Updated multiple files simultaneously
   - Lost track of working state

### ✅ THE SOLUTION THAT WORKED

**Step 1: Emergency Revert**
```bash
git reset --hard 643d373d  # Reverted to last stable commit
```

**Step 2: Minimal Safe Changes**
- Set Birmingham terminal location to: `tml_Ec1ew5JmBCOox5`
- All locations use COLLECT account: `pk_live_51JFk2OLeFHoi9neBTLR6uDHCFKQhj8izByCvifayl1SJuTkrnpMOvukln7e1ZVP36EPBwAq2FVUxuEJuLbod9JMM00EOkZEkO5`
- ONE Stripe secret key in Netlify: `STRIPE_SECRET_KEY`

**Step 3: UWM Fix**
- Factory reset UWM reader
- Re-registered as "UWM-POS-Reader-2" 
- Location: `tml_GQyQdQAFhMZZ0y` (UWM-Cafe)
- Reader ID: `tmr_GTU8A9NV4eMUvN`

### 📋 CURRENT WORKING CONFIGURATION

```javascript
// js/stripe-test-mode.js - Terminal Configuration
terminalConfig: {
    birmingham: {
        location: 'tml_Ec1ew5JmBCOox5',  // Be Well LifeStyle Centers
        reader: 'tmr_FT7JBqE5jJCb5U'     // S700 reader
    },
    berkley: {
        location: 'tml_NYuqIejojArJJA',   // Berkley (no readers yet)
        reader: 'tmr_FT7J9dQZl3MUoq'     // S700 reader
    },
    uwm: {
        location: 'tml_GQyQdQAFhMZZ0y',   // UWM-Cafe 
        reader: 'tmr_GTU8A9NV4eMUvN'     // New UWM S700 reader
    }
}

// All locations use COLLECT account keys
locationKeys: {
    birmingham: 'pk_live_51JFk2OLeFHoi9neBTLR6uDHCFKQhj8izByCvifayl1SJuTkrnpMOvukln7e1ZVP36EPBwAq2FVUxuEJuLbod9JMM00EOkZEkO5',
    berkley:    'pk_live_51JFk2OLeFHoi9neBTLR6uDHCFKQhj8izByCvifayl1SJuTkrnpMOvukln7e1ZVP36EPBwAq2FVUxuEJuLbod9JMM00EOkZEkO5',
    uwm:        'pk_live_51JFk2OLeFHoi9neBTLR6uDHCFKQhj8izByCvifayl1SJuTkrnpMOvukln7e1ZVP36EPBwAq2FVUxuEJuLbod9JMM00EOkZEkO5'
}
```

### 🚨 CRITICAL RULES (NEVER FORGET)

1. **ALL locations MUST use COLLECT account** - Never split accounts again
2. **ONE secret key only** - STRIPE_SECRET_KEY in Netlify
3. **Terminal locations are SACRED** - Don't change without testing
4. **One change at a time** - Test before next change
5. **Birmingham is the baseline** - If it works there, copy that config

### 💰 REVENUE PROBLEM (CURRENT STATE)

**Issue**: All money goes to one COLLECT account
**Safe Solution**: Use Stripe Connect or metadata tags
**Dangerous Solution**: Multiple accounts (THIS IS WHAT BROKE TODAY)

### 🛠️ SAFE COMMANDS FOR FUTURE

```bash
# Check current terminal configuration
grep -A5 "terminalConfig" js/stripe-test-mode.js

# Verify all locations use same key
grep "pk_live" js/stripe-test-mode.js | sort | uniq -c

# Check backend terminal locations
grep -A5 "terminalLocations" netlify/functions/utils/stripe-location-config.js
```

### 📱 READER INFORMATION

**Birmingham Readers** (2):
- Location: `tml_Ec1ew5JmBCOox5` (Be Well LifeStyle Centers)
- Both readers at this location

**UWM Reader**:
- Reader: UWM-POS-Reader-2
- Serial: STR70Z1D517003583
- Location: `tml_GQyQdQAFhMZZ0y` (UWM-Cafe)
- Reader ID: `tmr_GTU8A9NV4eMUvN`

**Berkley**:
- No readers registered yet
- Ready for future readers

### 🔧 IF READERS STOP WORKING AGAIN

1. **Check Stripe Dashboard first**
   - Are readers showing "Online"?
   - What location are they registered to?
   
2. **Verify configuration matches**
   ```bash
   # Frontend location IDs
   grep -A10 "stripeLocationMap" staff/cafe-pos.html
   
   # Backend location IDs  
   cat netlify/functions/utils/stripe-location-config.js
   ```

3. **Clear browser cache**
4. **Never change multiple things**
5. **Call for help if unsure**

### 💡 KEY LESSONS LEARNED

1. **Simple is better** - One account for all locations works
2. **Test incrementally** - One change, one test
3. **Document everything** - This file saved us
4. **Revert when in doubt** - Better to go back than break more
5. **Reader registration matters** - Location IDs must match exactly

---

**VERSION**: v3.10.0 (Terminal Fix Complete)
**DATE**: December 9, 2025
**STATUS**: All readers working, revenue consolidation pending
**NEXT**: Implement Stripe Connect for location-based revenue