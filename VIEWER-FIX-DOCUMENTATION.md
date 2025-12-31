# Patient Form Viewer Fix Documentation

## Issue Summary
The patient form viewer was showing "Not provided" for fields that were actually filled out in the forms. This was due to field name mismatches between what the forms send and what the viewer expects.

## Root Cause
The chiropractic intake form (and potentially other forms) use different field names than what the viewer was looking for:

### Field Name Mismatches:
- **Phone**: Form sends `mobile_phone`, viewer expected `phone`
- **Address Line 1**: Form sends `address1`, viewer expected `address` or `address_1`
- **Address Line 2**: Form sends `address2`, viewer expected `address_2`
- **ZIP Code**: Form sends `zip_code`, viewer sometimes expected `zip`

## Solutions Implemented

### 1. Fixed Existing Viewer (`view-patient-form.html`)
Updated the field lookups to check for all possible field name variations:

```javascript
// Phone field now checks for both 'phone' and 'mobile_phone'
const phone = fullForm?.phone || data.phone || data.mobile_phone || 'Not provided';

// Address field now checks for 'address', 'address_1', and 'address1'
const address1 = fullForm?.address || data.address || data.address_1 || data.address1 || 'Not provided';

// ZIP code now checks for both 'zip_code' and 'zip'
const zipCode = fullForm?.zip_code || data.zip_code || data.zip || 'Not provided';
```

### 2. Created Dynamic Viewer (`view-patient-form-dynamic.html`)
A completely new viewer that:
- Displays ALL fields from the submitted form without any predefined structure
- Shows fields exactly as they were submitted (like a print view)
- Includes a search/filter feature to find specific fields
- Automatically formats field names for display
- Handles all data types (strings, arrays, objects, booleans, signatures)

## Testing
Created `test-viewer-fix.html` to verify the fixes work correctly. This page:
1. Creates test data with the actual field names used by forms
2. Provides links to test both viewers
3. Shows what test data was created

## Usage

### For Fixed Viewer:
```html
<a href="/staff/view-patient-form.html?type=chiropractic-intake&id=12345">View Form</a>
```

### For Dynamic Viewer (Recommended):
```html
<a href="/staff/view-patient-form-dynamic.html?type=chiropractic-intake&id=12345">View Form</a>
```

## Recommendations

1. **Use the Dynamic Viewer** for new implementations as it:
   - Doesn't require updating when forms change
   - Shows all submitted data
   - Works like a true "print view"

2. **Form Standardization**: Consider standardizing field names across all forms to prevent future issues:
   - Always use `phone` (not `mobile_phone`)
   - Always use `address_1` and `address_2` (not `address1`/`address2`)
   - Always use `zip_code` (not `zip`)

3. **Testing**: Always test form submissions with the viewer to ensure all fields display correctly

## Files Changed
1. `/staff/view-patient-form.html` - Updated field mappings
2. `/staff/view-patient-form-dynamic.html` - New dynamic viewer
3. `/test-viewer-fix.html` - Test page for verification
4. This documentation file

## Date: 2025-09-11
## Version: 3.9.14