# Email Marketing - Active Patient Filter Fix

## Issue
The email marketing system is trying to filter by `is_active` column which doesn't exist in the `master_patients` table.

## Solution

### Step 1: Run the SQL Migration
1. Go to your Supabase dashboard: https://supabase.com/dashboard
2. Navigate to the SQL Editor
3. Copy and paste the contents of `/sql/add-is-active-to-master-patients.sql`
4. Click "Run" to execute the migration

### Step 2: Verify the Migration
After running the migration, you should see:
- The `is_active` column added to `master_patients` table
- All existing patients marked as active (true)
- An index created for performance

### Step 3: Update the Functions (Already Done)
The functions are already set up to use the `is_active` column once it exists:
- `email-marketing-recipients.js` - Will filter active patients
- `add-email-patients.js` - Will mark new patients as active

## How It Works

### For Email Campaigns
When sending emails to "All Active Patients", the system will:
1. Only include patients where `is_active = true`
2. Skip inactive patients automatically
3. Show accurate recipient counts

### For Individual Emails
When adding new email addresses:
1. New patients are automatically marked as active
2. You can later mark patients as inactive if needed
3. Inactive patients won't appear in "All Active Patients" lists

## Managing Patient Status
To mark patients as inactive (future feature):
```sql
-- Mark specific patient as inactive
UPDATE master_patients 
SET is_active = false 
WHERE email = 'patient@example.com';

-- Reactivate a patient
UPDATE master_patients 
SET is_active = true 
WHERE email = 'patient@example.com';
```

## Benefits
- Better email list management
- Comply with unsubscribe requests
- Keep historical patient data while excluding from marketing
- Improved campaign targeting

## Current Status
- Migration script created: `/sql/add-is-active-to-master-patients.sql`
- Functions updated to handle is_active column
- Ready to run migration in Supabase