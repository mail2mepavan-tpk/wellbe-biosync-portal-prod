# Authentication Timeout Fix Documentation
**Date**: October 17, 2025
**Version**: v3.9.23
**Issue**: Gabby being logged out when switching tabs or refreshing page

## Problem Summary
- Gabby reported being logged out every time she:
  - Refreshes the page
  - Switches to a different tab
  - Switches to a different program
  - Returns to the front desk dashboard
- This was causing significant workflow disruption

## Root Causes Identified
1. **Inactivity Timeout**: Set to only 2 hours (should be 8 hours)
2. **Tab Visibility Handler**: Logging out users when tab hidden for >8 hours
3. **Page doesn't differentiate**: Front desk needs longer timeouts than other pages

## Solutions Implemented

### 1. Extended Inactivity Timeout
**File**: `/auth-system.js`
**Change**: Line 16
```javascript
// BEFORE:
this.inactivityTimeout = 2 * 60 * 60 * 1000; // 2 hours

// AFTER:
this.inactivityTimeout = 8 * 60 * 60 * 1000; // 8 hours - increased from 2 hours for front desk
```

### 2. Special Handling for Front Desk Pages
**File**: `/auth-system.js`
**Change**: Lines 911-922
```javascript
if (hiddenDuration > maxHiddenTime) {
    // Special handling for front desk pages
    if (window.location.pathname.includes('front-desk')) {
        console.log('Page was hidden for', Math.round(hiddenDuration/1000/60), 'minutes - keeping session active for front desk');
        // Update activity timestamp instead of logging out
        this.updateSessionActivity();
    } else {
        console.log('Page was hidden too long - forcing logout');
        this.logout();
        return;
    }
}
```

### 3. Cache Busting for Browser Update
**File**: `/front-desk-dashboard.html`
**Change**: Line 14
```javascript
// BEFORE:
<script src="auth-system.js?v=20251015-rmoss-fix"></script>

// AFTER:
<script src="auth-system.js?v=20251017-gabby-timeout-fix"></script>
```

**File**: `/staff-auth.html`
**Change**: Line 12
```javascript
// BEFORE:
<script src="auth-system.js"></script>

// AFTER:
<script src="auth-system.js?v=20251017-gabby-timeout-fix"></script>
```

## Additional Files Created

### 1. Berkley Update Tool
**File**: `/update-berkley-system.html`
- Simple interface for Berkley staff to update their systems
- Links to both check-in kiosk and front desk dashboard
- Instructions for clearing cache

## Testing Instructions

1. **For Gabby (Birmingham)**:
   - Clear browser cache (Cmd+Shift+Delete on Mac)
   - Log in to front desk dashboard
   - Test switching tabs - should NOT log out
   - Test refreshing page - should NOT log out
   - Test leaving tab hidden for 30+ minutes - should stay logged in

2. **For Berkley Location**:
   - Navigate to bewelllifestylecenters.com/update-berkley-system.html
   - Follow on-screen instructions
   - Update both iPad check-in and front desk dashboard

## What This Fixes
1. ✅ No more logout on tab switch
2. ✅ No more logout on page refresh
3. ✅ 8-hour sessions for front desk (was 2 hours)
4. ✅ Front desk pages have special handling
5. ✅ Session persists when switching programs

## Important Notes
- Other pages (non-front-desk) still have normal timeouts
- Session data is preserved in localStorage
- Browser cache MUST be cleared for changes to take effect
- All three locations (Birmingham, Berkley, UWM) benefit from this fix

## Rollback Instructions (if needed)
1. Change auth-system.js line 16 back to 2 hours:
   ```javascript
   this.inactivityTimeout = 2 * 60 * 60 * 1000; // 2 hours
   ```
2. Remove the special handling in visibility change handler
3. Update script version tags to force reload

## Files Modified
1. `/auth-system.js` - Main authentication system
2. `/front-desk-dashboard.html` - Updated script version
3. `/staff-auth.html` - Updated script version
4. `/update-berkley-system.html` - NEW file for Berkley updates

## Git Commit Message
```
Fix authentication timeout issues for front desk

- Extend inactivity timeout from 2 to 8 hours
- Add special handling for front desk pages on tab switch
- Prevent logout when switching tabs or refreshing
- Create Berkley system update tool
- Update script versions for cache busting

Fixes: Gabby being logged out constantly
```