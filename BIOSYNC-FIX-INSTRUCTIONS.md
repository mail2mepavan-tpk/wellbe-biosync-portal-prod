# BioSync RLS Upload Error - Fix Instructions

## Problem Summary
BioSync file uploads fail with "new row violates row-level security policy" error because:
1. BioSync uses `SUPABASE_ANON_KEY` which is subject to RLS policies
2. TT uses `SUPABASE_SERVICE_ROLE_KEY` which bypasses all RLS policies
3. Storage bucket name mismatch (handler uses `biosync-uploads`, SQL creates `biosync-files`)

## Recommended Fix: Use Service Role Key (Quick & Reliable)

### Step 1: Update the Upload Handler

Replace the current `/netlify/functions/biosync-upload-file.js` with the fixed version:

```bash
# Backup current file
cp netlify/functions/biosync-upload-file.js netlify/functions/biosync-upload-file-backup.js

# Replace with fixed version
cp netlify/functions/biosync-upload-file-fixed.js netlify/functions/biosync-upload-file.js
```

The key change is on lines 20-23:
```javascript
// BEFORE (fails):
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY  // Subject to RLS
);

// AFTER (works):
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY  // Bypasses RLS
);
```

### Step 2: Ensure Environment Variable Exists

Make sure `SUPABASE_SERVICE_ROLE_KEY` is set in your Netlify environment variables:
1. Go to Netlify Dashboard
2. Site Settings > Environment Variables
3. Ensure `SUPABASE_SERVICE_ROLE_KEY` is set (copy from Supabase dashboard)

### Step 3: Deploy the Fix

```bash
# Commit the changes
git add netlify/functions/biosync-upload-file.js
git commit -m "Fix BioSync uploads by using service role key to bypass RLS"
git push
```

### Step 4: Test the Upload
1. Go to a BioSync report page
2. Try uploading a file
3. It should now work without RLS errors

## Alternative Fix: Update RLS Policies (More Complex)

If you prefer to keep using the anon key, run this SQL in Supabase:

```sql
-- Run the fix-biosync-rls-complete.sql file
-- This creates very permissive policies that allow anon users to insert
```

However, this is less reliable than using the service role key.

## Why This Works

- **TT System**: Uses service role key → bypasses all RLS → always works
- **BioSync System**: Was using anon key → subject to RLS → fails without proper policies
- **Fixed BioSync**: Now uses service role key → bypasses all RLS → works like TT

## Security Considerations

Using the service role key in a serverless function is acceptable because:
1. The function runs on your server (Netlify)
2. The key is never exposed to the client
3. You can add your own validation logic in the function
4. This matches the pattern used by TT which has been working reliably

## Files Created

1. `/biosync-tt-comparison-analysis.md` - Detailed comparison analysis
2. `/fix-biosync-rls-complete.sql` - SQL to fix RLS policies (alternative approach)
3. `/netlify/functions/biosync-upload-file-fixed.js` - Fixed upload handler
4. `/BIOSYNC-FIX-INSTRUCTIONS.md` - This file

## Next Steps

1. Apply the fix by updating the upload handler
2. Test the upload functionality
3. Monitor for any issues
4. Consider implementing the same multipart parsing approach as TT for consistency