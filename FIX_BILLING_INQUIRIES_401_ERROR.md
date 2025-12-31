# Fix for Billing Inquiries 401 Error

## Problem Summary

The billing inquiries page is getting 401 (Unauthorized) errors when trying to access Supabase, even though the user is logged into the Be Well app. This happens because:

1. The Be Well app uses its own custom authentication system (stored in localStorage)
2. Supabase has Row Level Security (RLS) enabled with policies that only allow authenticated users
3. The app is making requests to Supabase as an anonymous user (using only the anon key)
4. The current RLS policies don't allow anonymous access to the required tables

## Quick Fix Solution

Apply the SQL script that grants anonymous access to the necessary tables. This allows the existing authentication system to continue working.

### Steps to Apply the Fix:

1. **Go to your Supabase Dashboard**
   - Navigate to https://supabase.com/dashboard
   - Select your project

2. **Open the SQL Editor**
   - Click on "SQL Editor" in the left sidebar

3. **Run the Fix Script**
   - Copy the entire contents of `/sql/fix-billing-inquiries-anon-access.sql`
   - Paste it into the SQL editor
   - Click "Run" to execute the script

4. **Verify the Fix**
   - Run the verification queries at the bottom of the script
   - You should see:
     - RLS is ENABLED on all three tables
     - Policies exist for anon role for SELECT, INSERT, UPDATE operations
     - Anon has full privileges on the tables

5. **Test the Application**
   - Go back to the billing inquiries page
   - The 401 errors should be resolved
   - You should be able to search patients and create billing inquiries

## What This Fix Does

The script adds Row Level Security policies that allow anonymous users to:
- **View** all patients and billing inquiries
- **Create** new patients and billing inquiries  
- **Update** existing records
- **Manage** attachments (if the attachments table exists)

## Security Considerations

⚠️ **Warning**: This fix allows any user with the Supabase URL and anon key to access patient data. This is necessary because the Be Well app doesn't use Supabase authentication.

For better security in the future, consider:
1. Implementing proper Supabase authentication alongside the existing system
2. Using a service account with limited permissions
3. Creating a backend API that validates Be Well auth before accessing Supabase

## Alternative Solutions (if the above doesn't work)

### Option 1: Disable RLS Completely (Not Recommended)
```sql
ALTER TABLE master_patients DISABLE ROW LEVEL SECURITY;
ALTER TABLE billing_inquiries DISABLE ROW LEVEL SECURITY;
ALTER TABLE billing_inquiry_attachments DISABLE ROW LEVEL SECURITY;
```

### Option 2: Use Service Role Key (Security Risk)
Replace the anon key in the application with the service role key, which bypasses RLS. This is dangerous as it gives full database access to the frontend.

### Option 3: Implement Proper Authentication (Best Long-term)
Modify the application to:
1. Create Supabase auth users when Be Well users log in
2. Pass the Supabase auth token with all requests
3. Update RLS policies to check for proper user roles

## Troubleshooting

If you still get 401 errors after applying the fix:

1. **Check if the tables exist**:
   ```sql
   SELECT table_name FROM information_schema.tables 
   WHERE table_schema = 'public' 
   AND table_name IN ('master_patients', 'billing_inquiries');
   ```

2. **Verify RLS policies**:
   ```sql
   SELECT * FROM pg_policies 
   WHERE tablename IN ('master_patients', 'billing_inquiries');
   ```

3. **Check browser console** for the exact error message

4. **Ensure the Supabase URL and anon key** in config.js are correct

## Files Modified

- Created: `/sql/fix-billing-inquiries-anon-access.sql` - SQL script to fix the permissions issue
- This documentation: `/FIX_BILLING_INQUIRIES_401_ERROR.md`

No application code changes are required - this is purely a database permissions issue.