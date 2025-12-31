# BE WELL BIOSYNC SYSTEM - COMPLETE BACKUP AND RECOVERY GUIDE
**Date**: August 4, 2025  
**Version**: v3.5.13  
**Status**: FULLY OPERATIONAL ✅

## 🚀 SYSTEM OVERVIEW

The BeWell BioSync system is now fully operational with:
- ✅ Multi-step intake form with progress tracking
- ✅ AI-powered health report generation using Claude API
- ✅ Database storage in Supabase
- ✅ Staff portal for viewing submissions
- ✅ Video hero section on landing page
- ✅ Role-based permissions (staff view, admin full control)

## 📁 CRITICAL FILES AND VERSIONS

### 1. Frontend Pages
```
/biosync.html (v3.5.12) - Landing page with video hero
/biosync-intake-multistep-complete.html (v3.5.11) - 5-step intake form
/biosync-thank-you.html - Post-submission page
/staff/biosync-reports-v2.html (v2.0.0) - Staff portal (database version)
/staff/view-biosync-report.html - Report viewer
```

### 2. Netlify Functions
```
/netlify/functions/biosync-intake-handler.js (v4.0.0) - Form handler with Supabase
/netlify/functions/generate-biosync-report.js (v3.5.9) - AI report generator
```

### 3. Database Configuration
```
/create-biosync-reports-table.sql - Supabase table schema
/fix-biosync-rls-simple.sql - Row Level Security fix
```

### 4. Styles
```
/biosync-styles.css - BioSync-specific styles
```

### 5. Video Assets
```
/videos/health-video-watermark2.mp4 - Current hero video
/videos/wellness-hero.mp4 - Backup video
```

## 🔧 CONFIGURATION REQUIREMENTS

### Netlify Environment Variables
```
ANTHROPIC_API_KEY - Claude API key for report generation
SUPABASE_URL - https://atkfcwdmmwayzyixlpum.supabase.co
SUPABASE_SERVICE_KEY - Service role key for database writes
SUPABASE_ANON_KEY - Already in code for reads
EMAIL_USER - (Optional) Gmail for notifications
EMAIL_PASS - (Optional) Gmail app password
OPS_EMAIL - (Optional) Where to send notifications
```

### Supabase Database
```sql
-- Table: biosync_reports
-- RLS: DISABLED (for simplicity)
-- Columns: id, created_at, form_data, patient_name, patient_email, 
--          patient_phone, report_html, report_status, etc.
```

## 📋 RECOVERY INSTRUCTIONS

### If System Crashes or Needs Restoration:

1. **Verify Git State**
   ```bash
   cd /Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working
   git log --oneline -5
   # Latest working commit: 90533cb
   ```

2. **Check Critical Files Exist**
   ```bash
   ls biosync*.html
   ls staff/biosync-reports-v2.html
   ls netlify/functions/biosync-intake-handler.js
   ```

3. **Restore From Git If Needed**
   ```bash
   git checkout 90533cb -- .
   ```

4. **Verify Database Table**
   - Go to Supabase SQL Editor
   - Run: `SELECT COUNT(*) FROM biosync_reports;`
   - If missing, run create-biosync-reports-table.sql

5. **Check Netlify Variables**
   - Verify SUPABASE_SERVICE_KEY exists
   - Verify ANTHROPIC_API_KEY exists

## 🎯 KEY IMPLEMENTATION DETAILS

### 1. Multi-Step Form Flow
- Steps: Personal Info (20%) → Insurance (40%) → Services (60%) → Health (80%) → Submit (100%)
- Data persisted in localStorage between steps
- Single submission at the end to Netlify function

### 2. Report Generation Flow
1. Form submits to `/netlify/functions/biosync-intake-handler`
2. Handler saves to Supabase database
3. Handler calls `/netlify/functions/generate-biosync-report`
4. Claude AI generates personalized health report
5. Report HTML saved back to database
6. Patient redirected to thank you page (no report shown)
7. Staff can view reports in portal

### 3. Video Implementation
- Hero section uses absolute positioning with transform
- Video positioning: `transform: translate(-50%, -20%)`
- Fallback to purple gradient if video fails

### 4. Database Schema Critical Fields
- `id` (UUID) - Primary key used in URLs
- `form_data` (JSONB) - Complete form submission
- `report_html` (TEXT) - Generated AI report
- `report_status` - pending/generated/failed

## 🐛 COMMON ISSUES AND FIXES

### Reports Not Showing in Portal
1. Check Supabase URL is correct: `https://atkfcwdmmwayzyixlpum.supabase.co`
2. Ensure RLS is disabled: `ALTER TABLE biosync_reports DISABLE ROW LEVEL SECURITY;`
3. Verify CDN URL: `https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2`

### Video Not Playing
1. Ensure video file is in git: `git add -f videos/health-video-watermark2.mp4`
2. Check video path has no spaces or proper encoding
3. Verify video element structure matches homepage

### Form Submissions Failing
1. Check SUPABASE_SERVICE_KEY in Netlify
2. Verify biosync_reports table exists
3. Check Netlify function logs for errors

## 📌 CURRENT WORKING STATE SUMMARY

As of August 4, 2025:
- **Landing Page**: biosync.html with health-video-watermark2.mp4
- **Intake Form**: Multi-step form saving to Supabase
- **Staff Portal**: Fetching from database successfully
- **Report Viewer**: Fixed to use database ID
- **Git Commit**: 90533cb (latest stable)

## 🔄 TO RESTORE THIS EXACT STATE

```bash
# 1. Go to correct directory
cd /Users/silviomac/Library/CloudStorage/Dropbox/WEBSITES_SECURE_BACKUP/be-well-website/main-working

# 2. Restore to this commit
git checkout 90533cb

# 3. Push to deploy
git push origin main --force

# 4. Run SQL in Supabase if needed
# Use contents of create-biosync-reports-table.sql
# Then: ALTER TABLE biosync_reports DISABLE ROW LEVEL SECURITY;

# 5. Verify environment variables in Netlify
```

## 📝 CONVERSATION CONTEXT

Key decisions made:
1. Used existing Supabase instance (same as patient check-in system)
2. Disabled RLS for simplicity (can be re-enabled with proper policies)
3. Chose to show reports only to staff, not patients directly
4. Used jsdelivr CDN due to Content Security Policy restrictions
5. Renamed video file to remove spaces for better compatibility

---
**This backup created on**: August 4, 2025, 10:30 PM PST  
**By**: Claude (Anthropic)  
**For**: Silvio - Be Well LifeStyle Centers