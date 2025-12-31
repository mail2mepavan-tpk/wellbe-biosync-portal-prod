# BioSync PDF Reading - Complete Fix Guide

## The Problem
BioSync AI is not reading uploaded PDFs. The analysis shows generic text like "Blood work files have been uploaded but not provided in this summary" instead of actual lab values.

## Root Causes Identified

1. **URL Storage Issue**: The `file_url` field in the database is either:
   - NULL/empty
   - Contains a path instead of a full URL
   - Has the URL in `metadata->public_url` instead

2. **Supabase getPublicUrl Issue**: The method returns an object with `publicUrl` property, not a direct URL

3. **AI Function Expecting Direct URLs**: Like TT, the AI needs direct HTTP URLs to fetch files

## Complete Solution

### Step 1: Fix Existing File URLs in Database
Run this SQL in Supabase:

```sql
-- Fix all existing file URLs
UPDATE biosync_uploaded_files 
SET file_url = CASE
    -- If metadata has public_url, use it
    WHEN metadata->>'public_url' IS NOT NULL AND metadata->>'public_url' LIKE 'http%' 
    THEN metadata->>'public_url'
    
    -- Otherwise construct from bucket path
    WHEN bucket_path IS NOT NULL 
    THEN 'https://atkfcwdmmwayzyixlpum.supabase.co/storage/v1/object/public/biosync-uploads/' || bucket_path
    
    -- Keep existing if valid
    ELSE file_url
END
WHERE file_url IS NULL 
   OR file_url = '' 
   OR NOT file_url LIKE 'http%';

-- Verify the fix
SELECT file_name, file_url 
FROM biosync_uploaded_files 
WHERE report_id = '1b19c0d1-785c-4c84-b92a-355f75fdddb3';
```

### Step 2: Deploy Fixed Upload Handler
The fixed upload handler (`biosync-upload-file-fixed.js`) ensures:
- Constructs full public URLs immediately
- Stores them in `file_url` field
- No reliance on getPublicUrl's object structure

### Step 3: Use V3 AI Function
The V3 function (`biosync-generate-comprehensive-analysis-v3.js`):
- Uses direct `file.file_url` like TT
- No complex URL resolution
- Proper PDF to base64 conversion
- Clear document headers for Claude

## Verification Steps

1. **Check File URLs**:
   - Open `/check-biosync-file-data.html`
   - Click "Check File Data"
   - Verify URLs start with `https://`

2. **Test Upload**:
   - Upload a new file
   - Check that `file_url` is populated correctly

3. **Test AI Generation**:
   - Click "Generate AI Analysis"
   - Should see actual blood work values in Section 5
   - No more "files uploaded but not provided" message

## Expected Result

The AI should generate a report with:
- Specific lab values in a table format
- HIGH/LOW indicators
- Actual numbers from the PDF
- Detailed analysis based on the blood work

## Emergency Fixes

If still not working:

1. **Manual URL Fix for Amanda's Report**:
```sql
UPDATE biosync_uploaded_files 
SET file_url = 'https://atkfcwdmmwayzyixlpum.supabase.co/storage/v1/object/public/biosync-uploads/reports/1b19c0d1-785c-4c84-b92a-355f75fdddb3/[FILENAME]'
WHERE report_id = '1b19c0d1-785c-4c84-b92a-355f75fdddb3'
  AND file_name = 'Lab work.pdf';
```

2. **Check Bucket Permissions**:
```sql
UPDATE storage.buckets 
SET public = true 
WHERE id = 'biosync-uploads';
```

3. **Use Debug Function**:
   - Deploy `biosync-debug-pdf-v2.js`
   - Run from test page to see exact errors

## Summary

The fix requires:
1. Database URLs to be full HTTP URLs
2. Upload handler to store URLs correctly
3. AI function to use direct URLs without resolution

This matches exactly how TT successfully handles PDFs.