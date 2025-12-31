# Fix for BioSync Upload Display Issue

## Problem Summary
Users report that uploaded documents show "upload successful" but don't appear in the interface. The "Additional Documents" section shows "No additional documents uploaded yet" even after successful uploads.

## Root Causes Identified

### 1. Table Schema Mismatch
There are two conflicting table schemas:
- Original schema expects `patient_id` as UUID and `report_id` as UUID with foreign key
- Fix script uses `patient_email` as TEXT and `report_id` as TEXT without foreign key

### 2. Field Naming Inconsistency
The upload function handles both camelCase and snake_case field names, but the frontend sends:
- `report_id` (snake_case)
- `submission_id` (not `patient_id` or `patientId`)

### 3. Query Column Name Issue
The `loadBloodWork` function queries for `upload_date` but the table might have `created_at` instead.

## Solution Steps

### Step 1: Verify Current Table Schema
First, check which schema is currently in use by running this query in Supabase SQL Editor:

```sql
SELECT 
    column_name, 
    data_type, 
    is_nullable
FROM information_schema.columns
WHERE table_name = 'biosync_uploaded_files'
ORDER BY ordinal_position;
```

### Step 2: Apply Database Fix
Run the appropriate fix based on your current schema:

#### If using UUID schema (recommended to switch to TEXT):
```sql
-- Drop the existing table and recreate with TEXT fields
DROP TABLE IF EXISTS biosync_uploaded_files CASCADE;

-- Create table with TEXT fields for flexibility
CREATE TABLE biosync_uploaded_files (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    report_id TEXT NOT NULL,
    patient_email TEXT,
    file_type TEXT NOT NULL,
    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_size INTEGER NOT NULL,
    mime_type TEXT NOT NULL,
    uploaded_by TEXT DEFAULT 'Staff',
    metadata JSONB,
    ai_analysis_status TEXT DEFAULT 'not_applicable',
    upload_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_biosync_uploaded_files_report_id ON biosync_uploaded_files(report_id);
CREATE INDEX idx_biosync_uploaded_files_patient_email ON biosync_uploaded_files(patient_email);
CREATE INDEX idx_biosync_uploaded_files_upload_date ON biosync_uploaded_files(upload_date DESC);

-- Enable RLS
ALTER TABLE biosync_uploaded_files ENABLE ROW LEVEL SECURITY;

-- Create policies for anonymous access (required for Netlify functions)
CREATE POLICY "Enable insert for all users" ON biosync_uploaded_files
    FOR INSERT TO anon, authenticated WITH CHECK (true);

CREATE POLICY "Enable read access for all users" ON biosync_uploaded_files
    FOR SELECT TO anon, authenticated USING (true);

-- Grant permissions
GRANT ALL ON biosync_uploaded_files TO anon;
GRANT ALL ON biosync_uploaded_files TO authenticated;
```

#### If already using TEXT schema, just ensure the column names are correct:
```sql
-- Add upload_date column if missing
ALTER TABLE biosync_uploaded_files 
ADD COLUMN IF NOT EXISTS upload_date TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Update any NULL upload_date values
UPDATE biosync_uploaded_files 
SET upload_date = created_at 
WHERE upload_date IS NULL;
```

### Step 3: Update Frontend Code
Update the `loadBloodWork` function in `biosync-reports-v2.html`:

```javascript
// Replace the query at line 489 (approximately)
const { data: uploadedFiles, error: filesError } = await supabase
    .from('biosync_uploaded_files')
    .select('*')
    .eq('report_id', reportId)
    .order('upload_date, created_at', { ascending: false }); // Try both columns
```

### Step 4: Update Upload Function
Ensure the upload function in `biosync-upload-file.js` handles the submission_id correctly:

```javascript
// Around line 171, update the patient_email assignment
patient_email: fields.patientId || fields.patient_id || fields.submission_id || fields.submissionId,
```

### Step 5: Storage Bucket Configuration
Ensure the storage bucket exists and has proper permissions:

1. Go to Supabase Dashboard → Storage
2. Create bucket "biosync-uploads" if it doesn't exist
3. Set it to PUBLIC
4. Add these RLS policies:
   - SELECT: Enable for all
   - INSERT: Enable for all
   - UPDATE: Enable for authenticated only
   - DELETE: Enable for authenticated only

### Step 6: Test the Fix
Use the debug page at `/debug-biosync-uploads.html` to:
1. Run System Status Check
2. Check Database Schema
3. Test Upload with Debug Info
4. Verify files appear in "Check Uploaded Files"

## Quick Verification Script
Run this in Supabase SQL Editor to check recent uploads:

```sql
-- Check last 10 uploads
SELECT 
    id,
    report_id,
    patient_email,
    file_name,
    file_type,
    upload_date,
    created_at,
    uploaded_by,
    metadata->>'public_url' as public_url
FROM biosync_uploaded_files
ORDER BY COALESCE(upload_date, created_at) DESC
LIMIT 10;

-- Check uploads for a specific report
SELECT * FROM biosync_uploaded_files 
WHERE report_id = 'YOUR_REPORT_ID_HERE';
```

## Additional Debugging
If uploads still don't show:

1. Check browser console for JavaScript errors
2. Check Network tab for failed API calls
3. Verify Netlify function logs for errors
4. Ensure environment variables are set in Netlify:
   - SUPABASE_URL
   - SUPABASE_ANON_KEY

## Emergency Workaround
If you need a quick fix while debugging, you can manually insert test data:

```sql
INSERT INTO biosync_uploaded_files (
    report_id, patient_email, file_type, file_name, 
    file_path, file_size, mime_type, metadata
) VALUES (
    'YOUR_REPORT_ID', 
    'patient@email.com', 
    'other', 
    'test-document.pdf',
    'biosync-files/test/test-document.pdf',
    1024,
    'application/pdf',
    '{"public_url": "https://your-url-here"}'::jsonb
);
```