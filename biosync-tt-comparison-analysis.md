# Deep Comparison: TT vs BioSync File Upload Systems

## Key Findings - Why TT Works but BioSync Fails

### 1. **Critical Difference: Authentication Method**

**TT System (WORKS):**
- Uses `SUPABASE_SERVICE_ROLE_KEY` in the upload handler
- Service role key bypasses ALL RLS policies
- Can insert into any table regardless of RLS rules

**BioSync System (FAILS):**
- Uses `SUPABASE_ANON_KEY` in the upload handler
- Anon key is subject to RLS policies
- Must have proper RLS policies to allow inserts

### 2. **Upload Handler Comparison**

#### TT Upload Handler (`/netlify/functions/tt-upload-file.js`):
```javascript
// Line 9-12: Uses SERVICE ROLE KEY
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY  // <-- BYPASSES RLS
);
```

#### BioSync Upload Handler (`/netlify/functions/biosync-upload-file.js`):
```javascript
// Line 18-21: Uses ANON KEY
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY  // <-- SUBJECT TO RLS
);
```

### 3. **Database Table RLS Policies**

#### TT Documents Table:
```sql
-- From fix-tt-documents-complete.sql
-- Line 44-45: VERY PERMISSIVE POLICY
CREATE POLICY "Allow all operations on tt_documents" ON tt_documents
    FOR ALL USING (true) WITH CHECK (true);
```

#### BioSync Uploaded Files Table:
```sql
-- From fix-biosync-uploads.sql
-- Line 32-35: Allows anon users to insert
CREATE POLICY "Enable insert for all users" ON biosync_uploaded_files
    FOR INSERT 
    TO anon, authenticated
    WITH CHECK (true);
```

### 4. **Storage Bucket Differences**

#### TT Storage:
- Bucket: `tt-documents`
- Public: true
- Policies allow service role operations

#### BioSync Storage:
- Bucket: `biosync-files` (in SQL) but handler uses `biosync-uploads`
- MISMATCH: Handler expects `biosync-uploads`, SQL creates `biosync-files`

### 5. **File Processing Differences**

#### TT:
- Uses custom multipart parsing
- Handles base64 encoding manually
- More robust error handling with fallback to public bucket

#### BioSync:
- Uses busboy library for multipart parsing
- More standard approach but less fallback options

## Root Cause Analysis

The BioSync upload fails with "new row violates row-level security policy" because:

1. **Wrong Supabase Client**: BioSync uses `SUPABASE_ANON_KEY` which is subject to RLS policies
2. **Bucket Name Mismatch**: Handler uses `biosync-uploads` but SQL creates `biosync-files`
3. **Incomplete RLS Setup**: Even though policies exist, the anon key may not have proper permissions

## Recommended Fixes

### Option 1: Quick Fix (Match TT's Approach)
Change BioSync to use the service role key like TT does.

### Option 2: Proper Fix (Keep Using Anon Key)
1. Fix the bucket name mismatch
2. Ensure RLS policies are properly set up
3. Grant explicit permissions to anon role

### Option 3: Hybrid Approach
Use service role key only for the insert operation, then switch back to anon key for other operations.