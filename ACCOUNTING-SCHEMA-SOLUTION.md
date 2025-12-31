# Accounting Schema API Access Solution

## The Problem
The accounting tables were created in a separate 'accounting' schema, but Supabase only exposes the 'public' schema through its REST API by default. This causes 404 errors when trying to access accounting tables.

## Solution 1: Configure Supabase Dashboard (Recommended)

### Steps:
1. **Go to Supabase Dashboard**
   - URL: https://supabase.com/dashboard/project/atkfcwdmmwayzyixlpum
   
2. **Navigate to API Settings**
   - Click on "Settings" in the left sidebar
   - Click on "API" submenu
   
3. **Find Exposed Schemas Setting**
   - Look for a field labeled "Exposed schemas" or "Schema"
   - It currently shows: `public`
   
4. **Add Accounting Schema**
   - Change the value to: `public,accounting`
   - Make sure there's no space after the comma
   
5. **Save Changes**
   - Click the Save or Update button
   - Wait 5-10 seconds for the API gateway to restart
   
6. **Test**
   - Return to `/accounting/test-database-connection.html`
   - Click "Test Connection"
   - Should now work properly

## Solution 2: Move to Public Schema (If Dashboard Access Not Available)

If you cannot modify the dashboard settings, run this migration:

```sql
-- This moves all accounting tables to public schema with accounting_ prefix
-- Run this in Supabase SQL Editor:
```

Then execute: `/sql/migrations/003-move-accounting-to-public-schema.sql`

This will:
- Create duplicate tables in public schema
- Copy all data
- Maintain all relationships
- Tables will be named: accounting_daily_entries, accounting_patient_entries, etc.

### After Migration:
Update the integration code in `/js/accounting-database-integration.js` to use the new table names:
- Change `accounting.daily_entries` to `accounting_daily_entries`
- Change `accounting.patient_entries` to `accounting_patient_entries`
- etc.

## Which Solution to Choose?

**Use Solution 1 if:**
- You have access to Supabase Dashboard
- You want to keep the clean schema separation
- You prefer the original design

**Use Solution 2 if:**
- You cannot access dashboard settings
- You need immediate access
- You don't mind prefixed table names

## Testing the Fix

After implementing either solution:
1. Open `/accounting/test-database-connection.html`
2. Click "Test Connection" - should show success
3. Click "Insert Sample Data" - should work
4. Click "Query Daily Entries" - should show data
5. Test the export-review integration

The accounting system is fully built and ready - it just needs one of these solutions to expose the tables to the API.