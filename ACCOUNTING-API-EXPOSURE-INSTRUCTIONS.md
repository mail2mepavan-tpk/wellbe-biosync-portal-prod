# Accounting Database API Exposure Instructions

## Issue
The accounting tables were created successfully in the 'accounting' schema, but they're not accessible via Supabase REST API, resulting in 404 errors.

## Solution
Supabase needs to be configured to expose the 'accounting' schema through its REST API.

### Step 1: Run the SQL Migration
Run the following SQL in Supabase SQL Editor:
```bash
/sql/migrations/002-expose-accounting-tables-api.sql
```

This will:
- Grant proper permissions to authenticated users
- Ensure the accounting schema is accessible

### Step 2: Configure Supabase Dashboard

1. **Go to Supabase Dashboard**
   - Navigate to your project at https://supabase.com/dashboard

2. **Access API Settings**
   - Go to Settings → API
   - Look for "Exposed schemas" section

3. **Add Accounting Schema**
   - You should see a field listing exposed schemas (probably just shows "public")
   - Add 'accounting' to the list of exposed schemas
   - The field should now show: `public, accounting` or `public,accounting`

4. **Save Changes**
   - Click Save or Apply Changes
   - Wait a few seconds for the API to restart

### Step 3: Test the Connection

1. **Return to Test Page**
   - Go back to `/accounting/test-database-connection.html`
   - Click "Test Connection" - should now show green success

2. **Run Schema Check**
   - Click "Check Schema" - should show accounting schema exists
   - Click "Check Tables" - should list all 7 tables

3. **Test Data Operations**
   - Click "Insert Sample Data" 
   - Click "Query Daily Entries" to verify

## Alternative Solution (If Dashboard Access Limited)

If you cannot access the Supabase dashboard settings, you can use the Supabase API configuration:

```javascript
// In your Supabase initialization, specify the schema
const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  db: {
    schema: 'accounting'
  }
})
```

Or access tables with schema prefix:
```javascript
// Instead of
supabase.from('daily_entries')

// Use
supabase.from('accounting.daily_entries')
```

## Verification Query

After exposing the schema, run this in SQL Editor to verify:
```sql
-- Check if accounting schema is accessible
SELECT schema_name 
FROM information_schema.schemata 
WHERE schema_name = 'accounting';

-- Check permissions
SELECT accounting.check_api_access();
```

## Common Issues

1. **Still Getting 404s?**
   - The API might need a few seconds to restart after configuration change
   - Try refreshing the page and testing again
   - Check browser console for exact error messages

2. **Permission Denied Errors?**
   - Make sure you're authenticated when testing
   - The test page should use the service role key for initial setup

3. **Schema Not Listed in Dashboard?**
   - Some Supabase plans might have limitations
   - Contact Supabase support if the option isn't available

## Next Steps

Once the accounting schema is exposed:
1. Test all database operations
2. Verify the export-review integration works
3. Test the analytics dashboard
4. Remove any debug code

The accounting system is fully built and ready - it just needs the API exposure configuration to work properly.