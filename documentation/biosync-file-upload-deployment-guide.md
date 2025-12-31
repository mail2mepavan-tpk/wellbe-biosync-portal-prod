# BioSync File Upload Implementation - Deployment Guide

## Overview
This guide covers the deployment of the BioSync file upload system that allows practitioners to attach lab results, imaging, and other documents to patient reports.

## Prerequisites
- Access to Supabase Dashboard
- Netlify deployment access
- Node.js environment for local testing

## Deployment Steps

### 1. Database Setup

#### Run the SQL Migration
1. Log into your Supabase Dashboard
2. Go to SQL Editor
3. Copy and run the contents of `/sql/create-biosync-uploaded-files-table.sql`
4. Verify the table was created:
   ```sql
   SELECT * FROM biosync_uploaded_files LIMIT 1;
   ```

### 2. Create Storage Bucket

1. In Supabase Dashboard, go to **Storage**
2. Click **Create a new bucket**
3. Configure the bucket:
   - Name: `biosync-uploads`
   - Public bucket: **Yes** (or configure RLS if you prefer private)
   - File size limit: 10MB
   - Allowed MIME types:
     - `application/pdf`
     - `image/jpeg`
     - `image/png`
     - `application/msword`
     - `application/vnd.openxmlformats-officedocument.wordprocessingml.document`

4. Set up bucket policies:
   ```sql
   -- Allow authenticated users to upload
   CREATE POLICY "Authenticated users can upload files"
   ON storage.objects FOR INSERT
   TO authenticated
   WITH CHECK (bucket_id = 'biosync-uploads');

   -- Allow authenticated users to view files
   CREATE POLICY "Authenticated users can view files"
   ON storage.objects FOR SELECT
   TO authenticated
   USING (bucket_id = 'biosync-uploads');

   -- Allow authenticated users to delete their own files
   CREATE POLICY "Users can delete own files"
   ON storage.objects FOR DELETE
   TO authenticated
   USING (bucket_id = 'biosync-uploads' AND auth.uid()::text = owner);
   ```

### 3. Install Dependencies

1. Navigate to the Netlify functions directory:
   ```bash
   cd netlify/functions
   ```

2. Install busboy for multipart form handling:
   ```bash
   npm install busboy
   ```

3. Verify package.json includes:
   ```json
   {
     "dependencies": {
       "busboy": "^1.6.0"
     }
   }
   ```

### 4. Deploy Files

#### Files to Deploy:
1. **Backend Function**: `/netlify/functions/biosync-upload-file.js`
2. **Frontend Updates**: `/staff/biosync-reports-v3.html`
3. **Report Viewer**: `/staff/view-biosync-report.html` (already updated)

#### Deployment Process:
1. Commit all changes to Git:
   ```bash
   git add .
   git commit -m "Add BioSync file upload functionality"
   git push origin main
   ```

2. Netlify will automatically deploy the changes

### 5. Verify Deployment

1. Open `/test-biosync-file-upload.html` in your browser
2. Click "Test Database" - should show success
3. Try uploading a test file
4. Verify the file appears in the uploaded files list

### 6. Test End-to-End

1. Go to BioSync Reports page (`/staff/biosync-reports-v3.html`)
2. Click "New Version" on any report
3. Upload a file (PDF, image, etc.)
4. Create the version
5. Click "View Files" to see uploaded files
6. Open the report viewer to see files displayed

## Configuration

### File Type Categories
The system categorizes files as:
- `bloodwork` - Lab results PDFs
- `lab_results` - Other lab documents
- `imaging` - X-rays, MRIs, etc.
- `notes` - Clinical notes
- `other` - Miscellaneous

### AI Analysis
Files marked as `bloodwork` are queued for AI analysis. To enable:
1. Implement PDF text extraction
2. Create AI analysis function
3. Update `ai_analysis_status` when complete

## Troubleshooting

### Common Issues

1. **"Table does not exist" error**
   - Run the SQL migration script
   - Check database permissions

2. **Upload fails with 404**
   - Ensure Netlify function is deployed
   - Check function logs in Netlify

3. **Files not showing in report**
   - Verify `file_count` column exists in biosync_reports
   - Check if trigger is working properly

4. **Storage bucket errors**
   - Verify bucket exists and is named correctly
   - Check bucket policies
   - Ensure file size is under 10MB

### Debug Mode
Add `?debug=true` to URLs for additional logging:
- `/staff/view-biosync-report.html?id=XXX&debug=true`

## Security Considerations

1. **File Validation**
   - Only allowed MIME types are accepted
   - File size limited to 10MB
   - Filenames are sanitized

2. **Access Control**
   - All staff can upload files
   - All staff can view files
   - Only admins can delete files

3. **Storage Security**
   - Files are organized by patient/report
   - Direct URLs require authentication
   - Consider encryption for sensitive files

## Next Steps

1. **Implement PDF Text Extraction**
   - Add PDF parsing library
   - Extract lab values for AI analysis

2. **Add Preview Features**
   - Image thumbnail generation
   - PDF preview in modal

3. **Bulk Operations**
   - Multi-file selection
   - Drag-and-drop zones
   - Bulk download

4. **Enhanced AI Analysis**
   - Automatic lab value extraction
   - Comparison with reference ranges
   - Trend analysis across versions

## Support

For issues or questions:
1. Check Netlify function logs
2. Review Supabase logs
3. Use test page for debugging
4. Contact technical support with error details