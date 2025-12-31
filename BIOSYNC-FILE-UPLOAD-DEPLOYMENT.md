# BioSync File Upload Implementation - Deployment Guide

## Overview
This document provides the complete deployment instructions for the BioSync file upload system that enables uploading and managing files (lab results, imaging, etc.) for BioSync reports with full Supabase Storage integration.

## Implementation Summary

### 1. **New/Updated Files**

#### Backend (Netlify Functions):
- **`/netlify/functions/biosync-upload-file.js`** - Production-ready file upload handler
  - Handles multipart form uploads using busboy
  - Validates file types and sizes (10MB limit)
  - Uploads to Supabase Storage with structured paths
  - Creates database records in biosync_uploaded_files table
  - Supports AI analysis queueing for blood work PDFs

#### Frontend:
- **`/staff/biosync-reports-v3.html`** - Updated with file upload UI
  - File selection with drag & drop support
  - Upload progress indicators
  - File type validation
  - Integration with version creation workflow
  - View uploaded files per report

- **`/staff/view-biosync-report.html`** - Enhanced to display uploaded files
  - Shows all files associated with a report
  - Download links and preview options
  - AI analysis status indicators
  - Responsive file grid layout

#### Database:
- **`/sql/create-biosync-uploaded-files-table.sql`** - Table schema
  - Stores file metadata and paths
  - Tracks AI analysis status
  - Links files to reports and patients

#### Testing:
- **`/test-biosync-file-upload.html`** - Test interface for upload functionality

### 2. **Dependencies to Install**

Add to `/netlify/functions/package.json`:
```json
{
  "dependencies": {
    "busboy": "^1.6.0"
  }
}
```

### 3. **Supabase Configuration**

#### A. Create Storage Bucket
1. Go to Supabase Dashboard > Storage
2. Create new bucket named `biosync-uploads`
3. Configure settings:
   - Public: Yes
   - File size limit: 10MB (10485760 bytes)
   - Allowed MIME types:
     ```
     application/pdf
     image/jpeg
     image/jpg
     image/png
     image/webp
     application/vnd.openxmlformats-officedocument.wordprocessingml.document
     application/msword
     ```

#### B. Run Database Migration
Execute the SQL in `/sql/create-biosync-uploaded-files-table.sql` in Supabase SQL Editor.

### 4. **Environment Variables**

Ensure these are set in Netlify:
- `SUPABASE_URL` - Your Supabase project URL
- `SUPABASE_SERVICE_KEY` - Service role key (for storage operations)

## Deployment Steps

### Step 1: Deploy Database Changes
```sql
-- Run in Supabase SQL Editor
-- Content from /sql/create-biosync-uploaded-files-table.sql
```

### Step 2: Create Storage Bucket
Option A - Via Dashboard:
1. Navigate to Storage in Supabase
2. Click "New Bucket"
3. Name: `biosync-uploads`
4. Set as Public
5. Configure file limits

Option B - Via JavaScript Console:
```javascript
const { createClient } = require('@supabase/supabase-js');
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

await supabase.storage.createBucket('biosync-uploads', {
    public: true,
    fileSizeLimit: 10485760,
    allowedMimeTypes: [
        'application/pdf',
        'image/jpeg',
        'image/jpg',
        'image/png',
        'image/webp',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'application/msword'
    ]
});
```

### Step 3: Deploy Code
1. Commit all changes to git
2. Push to main branch
3. Netlify will automatically:
   - Install dependencies (including busboy)
   - Deploy updated functions
   - Update static files

### Step 4: Test Deployment
1. Navigate to `/test-biosync-file-upload.html`
2. Test file uploads with various file types
3. Verify files appear in Supabase Storage
4. Check database records are created
5. Test file viewing in biosync-reports-v3.html

## Usage Guide

### For Staff Users:

#### Creating a New Version with Files:
1. Go to BioSync Reports v3
2. Click "New Version" on any report
3. Provide version reason
4. Upload files:
   - Drag & drop or click to select
   - Multiple files supported
   - Progress indicator shows upload status
5. Optionally add AI instructions
6. Click "Create Version"

#### Viewing Uploaded Files:
1. In report list, click "X files" button
2. Modal shows all files with:
   - Preview/download options
   - Upload metadata
   - AI analysis status
3. In report view, files appear in dedicated section

### File Type Categories:
- **bloodwork** - Blood test results (triggers AI analysis)
- **lab_results** - General lab results
- **imaging** - X-rays, MRIs, etc.
- **notes** - Clinical notes
- **other** - Miscellaneous documents

## Security Considerations

1. **File Validation**:
   - Size limit: 10MB per file
   - Type restrictions enforced
   - Filename sanitization

2. **Access Control**:
   - Files stored with patient/report structure
   - RLS policies control database access
   - Public bucket with obfuscated paths

3. **Error Handling**:
   - Failed uploads cleaned up automatically
   - Comprehensive error messages
   - Graceful degradation

## Troubleshooting

### Common Issues:

1. **"Bucket not found" error**:
   - Ensure storage bucket is created
   - Check bucket name matches code

2. **Upload fails with 413**:
   - File exceeds 10MB limit
   - Check Netlify function size limits

3. **Files not displaying**:
   - Verify biosync_uploaded_files table exists
   - Check RLS policies are applied
   - Ensure public URL is accessible

### Debug Checklist:
- [ ] Storage bucket exists and is public
- [ ] Database table created with indexes
- [ ] Environment variables set correctly
- [ ] Dependencies installed (busboy)
- [ ] File permissions in storage bucket

## Future Enhancements

1. **AI Analysis Integration**:
   - PDF text extraction
   - Blood work value parsing
   - Automated insights generation

2. **Advanced Features**:
   - File compression
   - Thumbnail generation
   - Virus scanning
   - Version comparison with file diffs

3. **UI Improvements**:
   - Inline file preview
   - Bulk download options
   - File organization tools

## Monitoring

Track system health:
```sql
-- Check recent uploads
SELECT 
    COUNT(*) as total_files,
    COUNT(DISTINCT report_id) as reports_with_files,
    SUM(file_size) / 1024 / 1024 as total_mb,
    MAX(created_at) as last_upload
FROM biosync_uploaded_files
WHERE created_at > NOW() - INTERVAL '7 days';

-- Check failed AI analyses
SELECT * FROM biosync_uploaded_files
WHERE ai_analysis_status = 'failed'
ORDER BY created_at DESC;
```

## Support

For issues or questions:
1. Check browser console for errors
2. Verify network requests in DevTools
3. Review Netlify function logs
4. Check Supabase logs for storage operations

---

**Version**: 1.0  
**Last Updated**: 2025-08-07  
**Status**: Production Ready