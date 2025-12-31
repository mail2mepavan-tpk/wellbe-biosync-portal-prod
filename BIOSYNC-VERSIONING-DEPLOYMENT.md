# BioSync AI Reporting Protocol v1.0 - Deployment Guide

## Overview
This guide covers the deployment of the BioSync versioning system that ensures reports are never overwritten and maintains complete version history.

## Prerequisites
- Access to Supabase dashboard
- Admin access to Be Well website
- Netlify deployment permissions

## Deployment Steps

### 1. Database Migration
Run the following SQL script in Supabase SQL Editor:

```bash
# File: /sql/biosync-versioning-migration.sql
```

This script will:
- Add versioning columns to biosync_reports table
- Create biosync_uploaded_files table
- Create version management functions
- Set up RLS policies

### 2. Create Storage Bucket
In Supabase Storage:
1. Create a new bucket called `biosync-files`
2. Set it to PUBLIC (files need to be viewable)
3. Add CORS policy if needed:
```json
[
  {
    "origin": ["*"],
    "methods": ["GET", "POST", "PUT", "DELETE"],
    "headers": ["*"],
    "maxAge": 3600
  }
]
```

### 3. Deploy Backend Functions
The following functions have been updated/created:
- `biosync-ai-analyze-instructions.js` - Updated with versioning support
- `biosync-upload-file.js` - New file upload handler

These will auto-deploy with your next Netlify push.

### 4. Update Frontend
Replace the current BioSync reports page:
```bash
# Current file: /staff/biosync-reports-v2.html
# New file: /staff/biosync-reports-v3.html
```

Or update any references to point to v3.

### 5. Environment Variables
Ensure these are set in Netlify:
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_KEY` (for storage operations)

## Testing Checklist

### Version Creation
- [ ] Manual version creation works
- [ ] Version notes are saved
- [ ] Version number increments correctly
- [ ] Previous version marked as not current

### AI Integration
- [ ] AI Assistant prompts for version creation
- [ ] AI Analysis in practitioner notes asks about versioning
- [ ] New versions created when requested
- [ ] Current version updated when versioning declined

### File Uploads
- [ ] File upload modal opens
- [ ] Files upload successfully
- [ ] Files appear in Supabase Storage
- [ ] File records created in database
- [ ] Files linked to correct report version

### Version Management
- [ ] Version dropdown shows all versions
- [ ] Switching versions updates display
- [ ] Version comparison works (admin only)
- [ ] Version history displays correctly

### Permissions
- [ ] Only admin can delete reports
- [ ] All staff can create versions
- [ ] All staff can upload files
- [ ] Version creation tracked by user

## Rollback Plan
If issues arise:
1. The original biosync_reports table structure is preserved
2. Switch back to biosync-reports-v2.html
3. The versioning columns can be dropped if needed
4. No existing functionality is broken

## Post-Deployment
1. Monitor for any errors in Netlify Functions logs
2. Check Supabase logs for database errors
3. Verify file uploads are working
4. Test with a real report creation and modification

## Future Enhancements
- PDF text extraction for blood work analysis
- Automatic version creation on significant changes
- Version diff visualization
- Bulk version management tools
- Version rollback functionality

## Support
For issues or questions:
- Check Netlify function logs
- Review Supabase database logs
- Verify all environment variables are set
- Ensure storage bucket permissions are correct

## Important Notes
1. **Never directly modify report_html** - always create a version
2. **All AI changes should prompt for versioning**
3. **File uploads are permanent** - linked to specific versions
4. **Version history is immutable** - for audit compliance

This versioning system ensures complete traceability and prevents accidental data loss while maintaining the flexibility to evolve reports over time.