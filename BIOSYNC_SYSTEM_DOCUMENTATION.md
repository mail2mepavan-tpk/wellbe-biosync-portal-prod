# BioSync Health Assessment System - Complete Documentation
**Version 3.8.0** | **Last Updated: August 10, 2025**

## Table of Contents
1. [System Overview](#system-overview)
2. [Architecture](#architecture)
3. [Features](#features)
4. [Installation & Setup](#installation--setup)
5. [Database Schema](#database-schema)
6. [API Documentation](#api-documentation)
7. [Workflow Documentation](#workflow-documentation)
8. [Troubleshooting](#troubleshooting)
9. [Duplication Guide](#duplication-guide)
10. [Recovery Instructions](#recovery-instructions)

---

## System Overview

BioSync is a comprehensive health assessment platform that combines patient intake forms, AI-powered report generation, file management, and staff tools for healthcare providers. The system is built on Netlify Functions, Supabase, and Anthropic's Claude AI.

### Key Components
- **Patient Portal**: Multi-step intake form with file uploads
- **AI Engine**: Claude-powered report generation with 19 health sections
- **Staff Dashboard**: Report management, practitioner notes, file handling
- **Email System**: Confirmations, gift cards, and notifications
- **File Management**: Upload, view, and delete functionality

### Technology Stack
```
Frontend: HTML, CSS, JavaScript (Vanilla)
Backend: Netlify Functions (Node.js)
Database: Supabase (PostgreSQL)
Storage: Supabase Storage
AI: Anthropic Claude API
Email: Nodemailer (Gmail SMTP)
Hosting: Netlify
```

---

## Architecture

### Directory Structure
```
/be-well-website/main-working/
├── biosync.html                           # Landing page
├── biosync-intake-multistep-complete.html # Patient intake form
├── biosync-thank-you.html                 # Confirmation page
├── /netlify/functions/
│   ├── biosync-intake-handler.js          # Form processor & AI
│   ├── biosync-upload.js                  # Signed URL generator
│   ├── biosync-generate-report-background.js # Async report gen
│   ├── biosync-send-confirmation-email.js # Email handler
│   ├── biosync-upload-final.js            # File upload handler
│   ├── biosync-delete-upload.js           # File deletion handler
│   └── biosync-fix-missing-html.js        # Report repair utility
├── /staff/
│   ├── biosync-reports-v2.html            # Staff dashboard
│   ├── view-biosync-report.html           # Report viewer
│   └── test-upload-final.html             # Upload testing tool
├── /sql/
│   ├── biosync-complete-database-structure.sql
│   ├── fix-uploads-table-complete.sql
│   └── create-email-verification-tables.sql
└── /documentation/
    └── BIOSYNC_SYSTEM_DOCUMENTATION.md    # This file
```

### Data Flow
```
Patient → Intake Form → Netlify Function → Supabase → AI Generation → Report Storage
                     ↓
                Email Confirmation → Gift Card System
                     ↓
              Staff Dashboard → View/Print/Edit Reports
```

---

## Features

### 1. AI Report Generation
**Function**: `biosync-intake-handler.js`

#### Process:
1. Receives form submission
2. Normalizes and validates data
3. Stores in Supabase
4. Triggers async AI generation
5. Creates 19-section health report

#### AI Sections Generated:
1. Patient Summary
2. Symptom Pattern Analysis
3. Nutritional Optimization Plan
4. Movement & Exercise Prescription
5. Sleep & Recovery Protocol
6. Stress Management Strategy
7. Hormone Balance Assessment
8. Gut Health Optimization
9. Detoxification Support
10. Weight Management Plan
11. Energy Optimization Protocol
12. Immune System Support
13. Cardiovascular Health Plan
14. Brain Health & Cognitive Function
15. Musculoskeletal Health
16. Preventive Care Recommendations
17. Diagnostic Testing Priorities
18. Service Recommendations
19. Three-Month Action Plan

#### Safety Gates:
```javascript
const contraindications = {
    'Testosterone Replacement': ['Pregnant', 'Prostate Cancer'],
    'HCG': ['Pregnant', 'Hormone-sensitive Cancer'],
    'High-Intensity Exercise': ['Severe Heart Disease', 'Recent Surgery']
};
```

### 2. File Upload System
**Functions**: `biosync-upload.js`, `biosync-upload-final.js`

#### Supported File Types:
- Blood work results (PDF, JPG, PNG)
- Medical records
- Insurance cards
- Photo IDs
- Supplement lists

#### Storage Structure:
```
/biosync-files/
├── uploads/
│   └── {report_id}/
│       └── {timestamp}_{filename}
```

#### Upload Process:
1. Generate signed URL (5-minute expiration)
2. Direct browser upload to Supabase
3. Store metadata in database
4. Display in staff dashboard

### 3. Delete Functionality
**Function**: `biosync-delete-upload.js`

#### Features:
- Confirmation dialog
- Storage and database cleanup
- Activity logging
- Auto-refresh UI

### 4. Email System
**Function**: `biosync-send-confirmation-email.js`

#### Email Types:
1. **Patient Confirmation**
   - Subject: "We Received Your BioSync Assessment!"
   - Contains verification link
   - $25 gift card offer

2. **Staff Notification**
   - New submission alert
   - Patient details
   - Direct link to report

#### Configuration:
```javascript
const emailConfig = {
    host: 'smtp.gmail.com',
    port: 587,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
};
```

### 5. Practitioner Notes
**Features**:
- Inline editing
- Audit trail
- Timestamp tracking
- User attribution

---

## Installation & Setup

### 1. Environment Variables
Create `.env` file in root:
```env
# Supabase Configuration
SUPABASE_URL=https://atkfcwdmmwayzyixlpum.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
SUPABASE_ANON_KEY=your-anon-key

# AI Configuration
ANTHROPIC_API_KEY=your-claude-api-key

# Email Configuration
EMAIL_USER=info@bewelllifestylecenters.com
EMAIL_PASS=your-app-specific-password
OPS_EMAIL=info@bewelllifestylecenters.com

# Feature Flags
BIOSYNC_ASYNC=true
BIOSYNC_DIAGNOSTIC=false

# Site Configuration
URL=https://bewelllifestylecenters.com
```

### 2. Database Setup
Run these SQL scripts in order:
1. `biosync-complete-database-structure.sql`
2. `create-email-verification-tables.sql`
3. `fix-uploads-table-complete.sql`

### 3. Storage Bucket Setup
Create bucket in Supabase:
- Name: `biosync-files`
- Public: Yes
- File size limit: 50MB
- Allowed MIME types: `image/*`, `application/pdf`

### 4. Netlify Configuration
Add environment variables in Netlify dashboard:
- All variables from `.env`
- Deploy settings: Node 18.x

---

## Database Schema

### Core Tables

#### biosync_reports
```sql
CREATE TABLE biosync_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    submission_id TEXT UNIQUE NOT NULL,
    form_data JSONB NOT NULL,
    patient_name TEXT,
    patient_email TEXT,
    patient_phone TEXT,
    location TEXT,
    services TEXT[],
    program_type TEXT,
    report_status TEXT DEFAULT 'pending',
    report_html TEXT,
    report_url TEXT,
    clinical_analysis TEXT,
    practitioner_notes TEXT,
    notes_updated_by TEXT,
    notes_updated_at TIMESTAMPTZ,
    ai_sections JSONB,
    version INTEGER DEFAULT 1,
    current_version BOOLEAN DEFAULT true,
    version_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    viewed_at TIMESTAMPTZ,
    processed_at TIMESTAMPTZ
);
```

#### biosync_uploaded_files
```sql
CREATE TABLE biosync_uploaded_files (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID REFERENCES biosync_reports(id) ON DELETE CASCADE,
    submission_id TEXT,
    patient_email TEXT,
    file_name TEXT NOT NULL,
    file_type TEXT,
    file_path TEXT,
    file_url TEXT,
    file_size INTEGER,
    mime_type TEXT,
    metadata JSONB DEFAULT '{}',
    uploaded_by TEXT,
    ai_analysis_status TEXT DEFAULT 'not_applicable',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### biosync_email_verifications
```sql
CREATE TABLE biosync_email_verifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email TEXT NOT NULL,
    submission_id TEXT,
    verification_token UUID DEFAULT gen_random_uuid(),
    gift_card_code TEXT,
    verified BOOLEAN DEFAULT false,
    verified_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '7 days'),
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### biosync_notes_audit
```sql
CREATE TABLE biosync_notes_audit (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID REFERENCES biosync_reports(id),
    practitioner_name TEXT,
    old_notes TEXT,
    new_notes TEXT,
    changed_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Row Level Security
All tables have RLS enabled with appropriate policies:
```sql
-- Example policy
CREATE POLICY "Staff can view all reports" ON biosync_reports
    FOR SELECT TO authenticated USING (true);

CREATE POLICY "Only admin can delete" ON biosync_reports
    FOR DELETE TO authenticated 
    USING (auth.jwt() ->> 'role' = 'admin');
```

---

## API Documentation

### Form Submission
**Endpoint**: `/.netlify/functions/biosync-intake-handler`
**Method**: POST
**Content-Type**: application/x-www-form-urlencoded

**Request Body**:
```javascript
{
    // Basic Information
    firstName: string,
    lastName: string,
    email: string,
    phone: string,
    birthDate: string,
    sex: string,
    
    // Health Information
    height: string,
    weight: string,
    bloodPressure: string,
    medications: string,
    supplements: string,
    conditions: string[],
    symptoms: string[],
    
    // Goals & Services
    healthGoals: string[],
    services: string[],
    programType: string,
    
    // Additional
    additionalInfo: string,
    consent: boolean
}
```

**Response**:
```javascript
{
    success: boolean,
    submissionId: string,
    message: string,
    reportUrl?: string
}
```

### File Upload
**Step 1 - Get Signed URL**:
```javascript
POST /.netlify/functions/biosync-upload
{
    fileName: string,
    fileType: string,
    category: string,
    submissionId: string
}

Response:
{
    uploadUrl: string,
    fileUrl: string,
    expiresIn: number
}
```

**Step 2 - Upload to Storage**:
```javascript
PUT {uploadUrl}
Content-Type: {fileType}
Body: File binary data
```

### File Deletion
**Endpoint**: `/.netlify/functions/biosync-delete-upload`
**Method**: POST
```javascript
{
    fileId: string,
    reportId: string,
    fileName: string
}

Response:
{
    success: boolean,
    message: string,
    deletedFile: {
        id: string,
        name: string
    }
}
```

---

## Workflow Documentation

### Patient Journey
```mermaid
graph LR
    A[Landing Page] --> B[Intake Form]
    B --> C[Submit Form]
    C --> D[AI Generation]
    D --> E[Thank You Page]
    E --> F[Email Confirmation]
    F --> G[Book Consultation]
    G --> H[Receive Report]
```

### Staff Workflow
1. **Dashboard Access**
   - Navigate to `/staff/biosync-reports-v2.html`
   - View all submissions
   - Filter by status, date, location

2. **Report Management**
   - Click "View Report" to open
   - Add practitioner notes
   - Upload additional files
   - Print for consultation

3. **File Management**
   - View uploaded files
   - Delete unnecessary files
   - Upload new documents

### AI Report Generation Flow
```javascript
// 1. Form submission triggers handler
const formData = parseFormData(event.body);

// 2. Normalize and validate
const normalizedData = normalizeFormData(formData);

// 3. Store in database
const report = await createReport(normalizedData);

// 4. Trigger async generation
await triggerAsyncReportGeneration(report.id);

// 5. Background process
const aiReport = await generateAIReport(report);

// 6. Update database
await updateReportWithAI(report.id, aiReport);
```

---

## Troubleshooting

### Common Issues

#### 1. AI Report Not Generating
**Symptoms**: Report stuck in "pending" status
**Solutions**:
- Check Anthropic API key
- Verify async processing is enabled
- Check Netlify function logs
- Use "Fix Report" button in dashboard

#### 2. File Upload Failures
**Symptoms**: "Failed to upload" error
**Solutions**:
- Verify storage bucket exists
- Check file size (max 50MB)
- Ensure correct MIME type
- Test with upload debug tool

#### 3. Email Not Sending
**Symptoms**: No confirmation emails
**Solutions**:
- Verify SMTP credentials
- Check Gmail app-specific password
- Review email logs in Supabase
- Test with manual send

#### 4. Delete Button Not Working
**Symptoms**: Files remain after delete
**Solutions**:
- Check browser console for errors
- Verify file permissions
- Ensure correct file path
- Check storage bucket name

### Debug Tools
1. **Upload Debugger**: `/staff/test-upload-final.html`
2. **Database Tester**: `/staff/test-database-insert.html`
3. **Report Fixer**: `biosync-fix-missing-html.js`

### Logs & Monitoring
- **Netlify Functions**: Dashboard > Functions > Logs
- **Supabase**: Dashboard > Logs > API
- **Browser Console**: Check for client-side errors

---

## Duplication Guide

### For New Clients

#### 1. Code Preparation
```bash
# Clone repository
git clone [repository-url] new-client-biosync

# Remove client-specific content
rm -rf .git
rm .env
find . -name "*.html" -exec sed -i 's/Be Well/[Client Name]/g' {} \;
```

#### 2. Supabase Setup
1. Create new Supabase project
2. Run all SQL scripts
3. Create storage bucket
4. Update connection strings

#### 3. Netlify Setup
1. Create new Netlify site
2. Connect to new repository
3. Add environment variables
4. Deploy

#### 4. Customization Checklist
- [ ] Update company name and branding
- [ ] Modify color scheme in CSS
- [ ] Update email templates
- [ ] Customize AI prompts for services
- [ ] Update video content
- [ ] Configure domain and SSL

#### 5. Testing Protocol
1. Submit test form
2. Verify AI generation
3. Test file uploads
4. Check email delivery
5. Validate staff dashboard
6. Test delete functionality

### Configuration Templates

#### Email Template
```html
<h2>Welcome to [Client Name] Health Assessment!</h2>
<p>Thank you for completing your BioSync health assessment...</p>
```

#### AI Prompt Customization
```javascript
const clientServices = {
    'Service 1': 'Description...',
    'Service 2': 'Description...'
};
```

---

## Recovery Instructions

### In Case of System Crash

#### 1. Immediate Recovery
```bash
# Navigate to project
cd /Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working/

# Check latest backup
ls -la backups/biosync-v3.8.0-*

# Restore if needed
cp -r backups/biosync-v3.8.0-[timestamp]/* .
```

#### 2. Database Recovery
```sql
-- Check table integrity
SELECT COUNT(*) FROM biosync_reports;
SELECT COUNT(*) FROM biosync_uploaded_files;

-- If tables missing, run:
-- /sql/biosync-complete-database-structure.sql
```

#### 3. Function Recovery
1. Check Netlify dashboard for function status
2. Redeploy if functions are failing
3. Verify environment variables

#### 4. Quick Verification
```javascript
// Test endpoints
fetch('/.netlify/functions/biosync-intake-handler', {method: 'GET'})
fetch('/.netlify/functions/biosync-upload', {method: 'GET'})
```

### Recovery Checklist
- [ ] Database tables exist and have data
- [ ] Storage bucket is accessible
- [ ] Environment variables are set
- [ ] Functions are deployed
- [ ] Email system is working
- [ ] AI API key is valid

---

## Version History

### v3.8.0 (August 10, 2025)
- Complete BioSync system implementation
- AI report generation with 19 sections
- File upload and deletion system
- Email confirmation with gift cards
- Practitioner notes with audit trail
- Staff dashboard with search and filters
- Report viewer with print functionality
- GitHub Action workflow fixes
- Comprehensive documentation

### Previous Versions
- v3.6.2 - Fixed AI report HTML generation
- v3.5.17 - One-step AI clinical copilot
- v3.5.0 - Initial BioSync implementation

---

## Maintenance & Updates

### Regular Maintenance Tasks
1. **Weekly**
   - Check error logs
   - Monitor storage usage
   - Review failed emails

2. **Monthly**
   - Update dependencies
   - Backup database
   - Archive old reports

3. **Quarterly**
   - Security audit
   - Performance optimization
   - Feature evaluation

### Update Procedure
1. Create backup: `npm run backup`
2. Test in development
3. Deploy to staging
4. Run test suite
5. Deploy to production
6. Monitor for 24 hours

---

## Contact & Support

**System Developer**: Claude (Anthropic)
**Implementation Date**: August 2025
**Documentation Version**: 1.0
**Last Updated**: August 10, 2025

For technical support, refer to:
- This documentation
- `/CLAUDE.md` for recovery phrases
- IT Technical Guide for detailed procedures
- GitHub repository for version control

---

*This document represents the complete technical specification and operational guide for the BioSync Health Assessment System v3.8.0*