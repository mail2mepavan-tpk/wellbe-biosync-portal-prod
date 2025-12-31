# Supabase Archives Setup Guide - 2 Years Retention

## Overview
This guide helps you set up Supabase to store archives for 2+ years, removing the 5MB localStorage limitation.

## Step 1: Create the Archives Table in Supabase

1. Go to your Supabase dashboard: https://app.supabase.com
2. Navigate to the SQL Editor
3. Copy and paste the contents of `archive-supabase-schema.sql`
4. Click "Run" to create the table and policies

## Step 2: Deploy the Updated Code

The code has been updated to automatically save archives to both localStorage (as backup) and Supabase (for long-term storage).

```bash
git add -A
git commit -m "Add Supabase archive storage for 2+ years retention"
git push origin main
```

## Step 3: Migrate Existing Archives

1. Go to the Front Desk Dashboard
2. You'll see a new button: "Migrate Archives to Cloud"
3. Click it to migrate all existing localStorage archives to Supabase
4. This process may take a few minutes depending on how many archives you have

Alternative: Use the Archive Viewer
1. Go to: https://bewelllifestylecenters.com/archive-viewer-supabase.html
2. Click "Migrate from LocalStorage"

## Step 4: Verify Archives

1. Go to the Supabase Archive Viewer: https://bewelllifestylecenters.com/archive-viewer-supabase.html
2. Select a date range and click "List Archives"
3. You should see all your archives with a "Cloud" indicator
4. Click "View" on any archive to see its contents

## How It Works

### Automatic Saving
- When you click "Send to Accounting" or "Print Report", archives are saved to:
  - localStorage (for immediate access and offline backup)
  - Supabase (for long-term storage, 2+ years)

### Archive Types
- `accounting_archive` - Main accounting archives
- `accounting_export` - Export data for accounting
- `daily_report` - Daily reports
- `patient_checkins` - Patient check-in data

### Location Support
- Archives are saved per location: Birmingham, Berkley, UWM
- Also saves an ALL_LOCATIONS merged archive

### Data Structure
Each archive contains:
- `archive_date` - The date of the archive
- `location` - Which office location
- `archive_type` - Type of archive
- `data` - The actual patient check-in data (JSON)
- `metadata` - Additional info like patient count, creation time
- `created_at` - When the archive was created
- `created_by` - Who created it (email from auth)

## Benefits

1. **Unlimited Storage** - No more 5MB limit
2. **2+ Years Retention** - Archives are kept for 2 years automatically
3. **Multi-Device Access** - Access archives from any device/browser
4. **Search Capability** - Search across all archives
5. **Automatic Backups** - Supabase handles backups
6. **Role-Based Security** - Only authorized users can access

## Accessing Archives

### From Front Desk Dashboard
- Archives are automatically loaded from Supabase when you select a date
- Falls back to localStorage if Supabase is unavailable

### From Archive Viewer
1. Direct Archive Viewer (localStorage only): `/archive-viewer-direct.html`
2. Supabase Archive Viewer (cloud): `/archive-viewer-supabase.html`

### From Daily Report
- When loading archives, it checks Supabase first, then localStorage

## Troubleshooting

### Archives Not Saving to Supabase
1. Check browser console for errors
2. Verify Supabase configuration in `/js/bewell-config.js`
3. Ensure the archives table was created successfully

### Migration Failed
1. Check which archives failed in the console
2. Try migrating individual dates using the archive viewer
3. Verify localStorage isn't corrupted

### Can't View Archives
1. Ensure you're logged in with proper permissions
2. Check that RLS policies were created
3. Verify the date range includes existing archives

## Storage Management

### Automatic Cleanup
- Archives older than 2 years are automatically deleted
- Run this SQL monthly to clean up old archives:
  ```sql
  SELECT cleanup_old_archives();
  ```

### Storage Statistics
- Click "Storage Stats" in the archive viewer to see:
  - Total number of archives
  - Archives by location
  - Archives by type
  - Date range of archives

## Security

- All archives require authentication to access
- Only staff/managers/admins can create archives
- Only admins can delete archives
- Data is encrypted in transit and at rest

## Cost Considerations

Supabase Free Tier includes:
- 500MB database space (enough for ~10+ years of archives)
- 2GB bandwidth/month
- Unlimited API requests

With 2 years of daily archives:
- ~730 archives × 3 locations = ~2,190 records
- ~20KB per archive × 2,190 = ~44MB total
- Well within free tier limits

## Questions?

Contact IT support or check the Supabase dashboard for real-time monitoring of archive storage.