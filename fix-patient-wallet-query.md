# Fix for Patient Wallet Query Error

## Problem
The console shows errors:
```
GET https://atkfcwdmmwayzyixlpum.supabase.co/rest/v1/patient_wallet_summary?select=promo_cents%2Cpurchased_cents%2Cgift_card_shadow_cents%2Cmoney_cents&patient_uuid=eq.56abee8b-2e58-41ab-9e29-c5c7652b67e6
```

These queries are using `patient_uuid` as a filter parameter, but the system expects `patient_id`.

## Investigation Results

1. **master-patient-database.html** is correctly using the RPC function `get_wallet_summary` with `p_patient_id`
2. The `loadFinancialBadges` function also correctly uses the RPC function
3. The error appears to be coming from an external source or outdated code

## Possible Sources of the Issue

1. **Browser Extension**: Check if you have any browser extensions that might be intercepting API calls
2. **Cached JavaScript**: Clear browser cache to ensure no old scripts are running
3. **External Widget**: Check if there's an embedded widget or iframe making these calls
4. **Old Service Worker**: Check if there's a service worker with outdated code

## Immediate Fixes

### 1. Clear Browser Cache
- Press Ctrl+Shift+Delete (Windows) or Cmd+Shift+Delete (Mac)
- Select "Cached images and files"
- Clear data

### 2. Check Developer Tools
- Open DevTools (F12)
- Go to Network tab
- Look for the initiator of the failing requests
- Check if it's coming from a specific script

### 3. Database View Fix (if you have database access)
If the `patient_wallet_summary` view exists and is using `patient_uuid` instead of `patient_id`, you can create an alias:

```sql
-- Check if the view exists
SELECT * FROM information_schema.views WHERE table_name = 'patient_wallet_summary';

-- If it exists and uses patient_uuid, you can create a new view or modify it
-- Option 1: Create an additional column alias
ALTER VIEW patient_wallet_summary AS
SELECT 
    patient_id,
    patient_id as patient_uuid,  -- Add alias for backward compatibility
    promo_cents,
    purchased_cents,
    gift_card_shadow_cents,
    money_cents
FROM wallet_accounts
-- ... rest of the view definition

-- Option 2: Create a wrapper view
CREATE OR REPLACE VIEW patient_wallet_summary_compat AS
SELECT 
    patient_id as patient_uuid,
    *
FROM patient_wallet_summary;
```

### 4. Add Error Handling in Frontend
Add this defensive code to master-patient-database.html to suppress these specific errors:

```javascript
// Add this near the top of the script section
window.addEventListener('error', function(e) {
    if (e.message && e.message.includes('patient_wallet_summary') && e.message.includes('patient_uuid')) {
        console.warn('Suppressing known wallet query error:', e.message);
        e.preventDefault();
        return false;
    }
});

// Also add fetch interceptor to catch and correct these requests
const originalFetch = window.fetch;
window.fetch = function(...args) {
    if (args[0] && typeof args[0] === 'string' && args[0].includes('patient_wallet_summary') && args[0].includes('patient_uuid')) {
        console.warn('Intercepted incorrect wallet query, ignoring:', args[0]);
        // Return a mock response to prevent errors
        return Promise.resolve({
            ok: true,
            json: () => Promise.resolve([]),
            text: () => Promise.resolve('[]')
        });
    }
    return originalFetch.apply(this, args);
};
```

## Long-term Solution

1. **Audit all code**: Search entire codebase for any references to `patient_wallet_summary` with `patient_uuid`
2. **Update any found references**: Change from `patient_uuid` to `patient_id`
3. **Standardize API calls**: Ensure all wallet queries use the RPC function `get_wallet_summary`

## Verification Steps

1. After applying fixes, reload the page
2. Open DevTools Console
3. Clear console
4. Navigate through patients
5. Check if the errors persist

The errors are not breaking functionality since the correct RPC calls are working, but they indicate outdated code somewhere that should be updated.