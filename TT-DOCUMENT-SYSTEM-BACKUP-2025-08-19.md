# Total Transformation Document System - Complete Backup
**Created**: August 19, 2025
**Version**: v3.8.10-TT-FORMS

## 🚨 PROBLEM SOLVED

### The Problem
Blood work uploads for Total Transformation patients weren't showing up in the system. Investigation revealed that the `tt_documents` table was completely missing from the database, causing all upload attempts to fail silently.

### Root Cause
- The `tt_documents` table was never created in the database
- Upload handlers were trying to insert into a non-existent table
- No error messages were shown to users, making it appear that uploads were successful

### The Solution
1. Created the `tt_documents` table with proper schema
2. Added indexes for performance
3. Set up Row Level Security policies
4. Created storage bucket for file uploads
5. Fixed the upload handlers to properly save documents
6. Added diagnostic tools to verify the system

## 📁 FILES CREATED/MODIFIED

### Database Scripts Created
1. **`/sql/fix-tt-documents-complete.sql`** - Complete table creation and fix script
2. **`/sql/create-tt-documents-bucket.sql`** - Storage bucket setup
3. **`/sql/verify-tt-documents-table.sql`** - Verification queries
4. **`/sql/debug-tt-documents.sql`** - Debug and check queries
5. **`/sql/debug-tt-documents-fixed.sql`** - Fixed debug queries
6. **`/sql/verify-tt-upload.sql`** - Upload verification

### Netlify Functions Created/Modified
1. **`/netlify/functions/tt-document-handler.js`** - Main document handler
2. **`/netlify/functions/tt-document-handler-debug.js`** - Debug version
3. **`/netlify/functions/tt-document-upload-direct.js`** - Direct upload handler
4. **`/netlify/functions/tt-create-documents-table.js`** - Table creation function

### Frontend Pages Created
1. **`/staff/tt-document-diagnostics.html`** - Diagnostics tool for staff
2. **`/staff/tt-documents-viewer.html`** - Document viewer interface
3. **`/test-tt-document-upload.html`** - Test upload page
4. **`/debug-tt-document-upload.html`** - Debug upload interface
5. **`/diagnose-tt-documents.html`** - System diagnostics page
6. **`/fix-tt-documents-table.html`** - Table fix utility

### Modified Files
1. **`/staff/tt-document-upload.html`** - Updated upload interface
2. **`/staff/tt-reports.html`** - Added document indicators
3. **`/netlify/functions/tt-intake-handler.js`** - Updated to track blood work
4. **`/netlify/functions/tt-intake-handler-enhanced.js`** - Enhanced version

## 🗄️ DATABASE SCHEMA

### tt_documents Table
```sql
CREATE TABLE tt_documents (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID NOT NULL REFERENCES master_patients(id),
    intake_id UUID REFERENCES tt_intakes(id),
    plan_id UUID REFERENCES tt_weekly_plans(id),
    file_name TEXT NOT NULL,
    file_type TEXT NOT NULL,
    file_size BIGINT,
    file_url TEXT,
    upload_type TEXT NOT NULL CHECK (upload_type IN ('blood_work', 'medical_record', 'supplement_list', 'progress_photo', 'other')),
    description TEXT,
    uploaded_by TEXT NOT NULL,
    uploaded_at TIMESTAMPTZ DEFAULT now(),
    is_active BOOLEAN DEFAULT true,
    metadata JSONB DEFAULT '{}'::jsonb
);

-- Indexes
CREATE INDEX idx_tt_documents_patient ON tt_documents(patient_id);
CREATE INDEX idx_tt_documents_intake ON tt_documents(intake_id);
CREATE INDEX idx_tt_documents_plan ON tt_documents(plan_id);
CREATE INDEX idx_tt_documents_active ON tt_documents(is_active);
CREATE INDEX idx_tt_documents_type ON tt_documents(upload_type);
CREATE INDEX idx_tt_documents_uploaded ON tt_documents(uploaded_at DESC);
```

### Storage Bucket Configuration
```sql
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'tt-documents', 
    'tt-documents', 
    true,
    52428800,  -- 50MB limit
    ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/jpg', 'image/gif', 'image/webp']
);
```

## 🔧 HOW THE SYSTEM WORKS NOW

### Upload Flow
1. **Patient or Staff initiates upload** via TT document upload page
2. **File is validated** for type and size (max 50MB)
3. **Direct upload to Supabase Storage** using presigned URL
4. **Document record created** in tt_documents table with metadata
5. **Audit log entry** created for tracking
6. **Document appears** in staff dashboard and patient view

### Document Types Supported
- **Blood Work** (PDF, Images) - Primary use case
- **Medical Records** (PDF)
- **Supplement Lists** (PDF, Images)
- **Progress Photos** (Images)
- **Other** (General category)

### Security Features
- Row Level Security enabled but permissive (using service key)
- File type validation (PDFs and images only)
- Size limit enforcement (50MB)
- Audit trail for all operations
- Soft delete with recovery option

## 🛠️ TESTING TOOLS

### Diagnostic Pages
1. **`/diagnose-tt-documents.html`** - Complete system diagnostics
   - Checks if table exists
   - Verifies bucket configuration
   - Tests upload functionality
   - Shows recent documents

2. **`/staff/tt-document-diagnostics.html`** - Staff diagnostic tool
   - View all documents
   - Filter by patient
   - Check upload status
   - Debug information

3. **`/test-tt-document-upload.html`** - Simple upload test
   - Basic file upload form
   - Tests direct upload
   - Shows response details

## 🚀 RECOVERY PROCEDURES

### If Documents Not Uploading
1. **Check table exists**:
   ```sql
   SELECT EXISTS (
       SELECT 1 FROM information_schema.tables 
       WHERE table_name = 'tt_documents'
   );
   ```

2. **Run complete fix script**:
   ```sql
   -- Run /sql/fix-tt-documents-complete.sql in Supabase SQL Editor
   ```

3. **Verify storage bucket**:
   ```sql
   SELECT * FROM storage.buckets WHERE id = 'tt-documents';
   ```

4. **Check recent uploads**:
   ```sql
   SELECT * FROM tt_documents 
   ORDER BY uploaded_at DESC 
   LIMIT 10;
   ```

### If Specific Patient's Documents Missing
1. **Find patient**:
   ```sql
   SELECT id, client_id, first_name, last_name 
   FROM master_patients 
   WHERE email = 'patient@email.com';
   ```

2. **Check their documents**:
   ```sql
   SELECT * FROM tt_documents 
   WHERE patient_id = 'patient-uuid-here'
   ORDER BY uploaded_at DESC;
   ```

3. **Check upload logs**:
   ```sql
   SELECT * FROM tt_audit_log 
   WHERE patient_id = 'patient-uuid-here' 
   AND action LIKE '%upload%'
   ORDER BY created_at DESC;
   ```

## 📋 API ENDPOINTS

### Document Upload
```
POST /.netlify/functions/tt-document-handler/upload
Body: {
    patient_id: UUID,
    intake_id: UUID (optional),
    file_name: string,
    file_type: string,
    upload_type: string,
    description: string (optional)
}
Response: {
    upload_url: string (presigned URL),
    document_id: UUID
}
```

### Get Documents
```
GET /.netlify/functions/tt-document-handler/list?patient_id=UUID
Response: {
    documents: [{
        id: UUID,
        file_name: string,
        upload_type: string,
        uploaded_at: timestamp,
        file_url: string
    }]
}
```

### Delete Document
```
DELETE /.netlify/functions/tt-document-handler/{document_id}
Response: {
    success: boolean
}
```

## 🔍 COMMON ISSUES AND FIXES

### Issue: "Table tt_documents does not exist"
**Fix**: Run the complete fix script `/sql/fix-tt-documents-complete.sql`

### Issue: "Permission denied for storage"
**Fix**: Ensure storage policies are set correctly:
```sql
CREATE POLICY "Public read access" ON storage.objects
    FOR SELECT USING (bucket_id = 'tt-documents');
```

### Issue: "File too large"
**Fix**: Maximum file size is 50MB. Compress PDFs or resize images before uploading.

### Issue: "Invalid file type"
**Fix**: Only PDFs and images (JPEG, PNG, GIF, WebP) are allowed.

## 📊 MONITORING QUERIES

### Daily Upload Count
```sql
SELECT 
    DATE(uploaded_at) as upload_date,
    COUNT(*) as upload_count,
    COUNT(DISTINCT patient_id) as unique_patients
FROM tt_documents
WHERE uploaded_at > now() - interval '7 days'
GROUP BY DATE(uploaded_at)
ORDER BY upload_date DESC;
```

### Documents by Type
```sql
SELECT 
    upload_type,
    COUNT(*) as count,
    ROUND(AVG(file_size/1024/1024.0), 2) as avg_size_mb
FROM tt_documents
WHERE is_active = true
GROUP BY upload_type
ORDER BY count DESC;
```

### Recent Activity
```sql
SELECT 
    d.uploaded_at,
    p.first_name || ' ' || p.last_name as patient_name,
    d.file_name,
    d.upload_type,
    d.uploaded_by
FROM tt_documents d
JOIN master_patients p ON d.patient_id = p.id
ORDER BY d.uploaded_at DESC
LIMIT 20;
```

## 🎯 KEY LEARNINGS

1. **Always verify table existence** before assuming database operations will work
2. **Add diagnostic tools** during development to catch issues early
3. **Use explicit error handling** to surface problems to users
4. **Create comprehensive fix scripts** that can recreate the entire system
5. **Document everything** for future recovery scenarios

## 📝 NOTES FOR FUTURE DEVELOPMENT

1. Consider adding OCR for blood work PDFs to extract values automatically
2. Add notification system when new documents are uploaded
3. Implement document versioning for tracking changes over time
4. Add bulk upload functionality for multiple files
5. Create patient portal view for patients to see their own documents

---

**This backup document contains everything needed to understand, debug, and recover the TT document upload system.**