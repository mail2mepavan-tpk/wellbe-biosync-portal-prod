# Accounting Database Rollback Guide

## Overview
This guide provides step-by-step instructions for rolling back the accounting database system if needed, while ensuring the current system continues to function.

## Important Notes
- **The existing system remains unchanged** - All current functionality continues to work
- **The database is an addition, not a replacement** - Rolling back only removes the new database features
- **No data loss** - All accounting data remains in localStorage and Supabase buckets

## When to Use This Rollback
Only use this rollback if:
1. The database system is causing issues
2. You need to temporarily disable database features
3. You're performing maintenance on the database

## Rollback Steps

### Step 1: Disable Database Integration
1. Comment out or remove the database integration script from pages:
```html
<!-- Comment out this line in export-review.html -->
<!-- <script src="../js/accounting-database-integration.js"></script> -->
```

### Step 2: Remove Database Tables (Optional)
Only if you want to completely remove the database:

1. Go to Supabase SQL Editor
2. Run the rollback script:
```sql
-- Path: sql/migrations/001-accounting-database-rollback.sql
-- This will remove all accounting database tables
```

### Step 3: Verify Current System Still Works
1. Test the export process from Front Desk
2. Verify Export Review page loads correctly
3. Confirm Daily Accounting Report works
4. Check that archives are still being saved

## What Remains After Rollback
- ✅ All localStorage data
- ✅ All Supabase bucket archives
- ✅ Current export/review/report workflow
- ✅ PDF generation and email functionality
- ✅ All existing features

## What Is Removed
- ❌ Database tables (if rollback SQL is run)
- ❌ Analytics dashboard database queries
- ❌ Dual-save functionality

## Recovery Process
To re-enable the database system later:

1. Run the migration SQL again:
```sql
-- Path: sql/migrations/001-accounting-database-setup.sql
```

2. Re-enable the integration script in pages
3. Test the database connection

## Emergency Contacts
If you encounter issues:
1. Check the test page: `/accounting/test-database-connection.html`
2. Review error logs in browser console
3. Verify Supabase connection

## Data Backup Locations
Your accounting data is safely stored in multiple locations:

1. **localStorage** (primary):
   - `accounting_export_YYYY-MM-DD`
   - `accounting_final_YYYY-MM-DD`
   - `accounting_archive_YYYY-MM-DD`

2. **Supabase Buckets** (cloud backup):
   - Path: `archives/[location]/YYYY/MM/accounting_final_YYYY-MM-DD.json`

3. **Database** (when enabled):
   - Schema: `accounting`
   - Tables: `daily_entries`, `patient_entries`, `service_entries`

## Testing After Rollback
Run these tests to ensure everything works:

1. Create a test export from Front Desk
2. Review and assign practitioners
3. Generate daily report
4. Export to PDF
5. Send test email

## Notes
- The rollback is reversible - you can re-enable the database at any time
- No changes are made to the existing system
- All current workflows remain intact
- The database is purely additive functionality

## Version Information
- Current System Version: v3.4.18
- Database Migration Version: 001
- Compatible with all existing features

---
Last Updated: 2025-09-04