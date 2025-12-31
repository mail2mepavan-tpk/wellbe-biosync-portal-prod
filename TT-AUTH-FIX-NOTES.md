# TT Reports Authentication Fix

**Date**: August 31, 2025
**Issue**: TT report viewer was checking for non-standard 'bewellUser' instead of using the existing Be Well authentication system

## What Was Fixed

The TT report viewer authentication was updated to use the standard Be Well authentication system:

1. **Old (incorrect) approach**:
   - Checked for `bewellUser` in localStorage
   - Used non-standard role names ('manager' instead of 'management')
   - No session expiration check

2. **New (correct) approach**:
   - Checks `bewell_current_user` first
   - Falls back to `bewell_staff_session` if needed
   - Validates session expiration
   - Uses standard role names: 'management', 'admin', 'staff'
   - Redirects to staff login with return URL if not authenticated

## How It Works Now

1. Checks for `bewell_current_user` in localStorage
2. If not found, checks `bewell_staff_session` and validates it hasn't expired
3. Validates user has one of the allowed roles
4. Redirects to `/staff-auth.html` if not authenticated
5. Redirects to `/access-denied.html` if authenticated but wrong role

## Testing

After logging in as admin/staff/management at `/staff-auth.html`, the TT report viewer at `/staff/tt/report-viewer.html` should now work correctly.