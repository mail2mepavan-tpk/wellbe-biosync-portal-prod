# Patient Check-in Cloud Setup Guide

## Quick Setup (5 minutes)

### 1. Setup Database in Supabase
1. Go to your Supabase dashboard: https://supabase.com/dashboard/project/atkfcwdmmwayzyixlpum
2. Click on "SQL Editor" in the left sidebar
3. Copy and paste the contents of `supabase-checkins-setup.sql`
4. Click "Run" to create the tables

### 2. Migrate Existing Data
1. Open: https://bewelllifestylecenters.com/migrate-checkins-to-cloud.html
2. Follow the 4 steps on the page:
   - Check Local Data
   - Connect to Cloud
   - Import to Cloud
   - Verify Cloud Data

### 3. Test the System
1. Open the front desk dashboard on Computer 1
2. Add a test check-in
3. Open the dashboard on Computer 2 (logged in)
4. Verify the check-in appears within 5 seconds

## How It Works
- Check-ins sync automatically every 5 seconds
- Data is stored both locally (backup) and in the cloud
- All logged-in computers see the same data
- Works with both old and new authentication systems

## Troubleshooting
- If check-ins don't sync: Refresh the page
- If migration fails: Use the backup tool first
- Cloud connection issues: Check internet connection

## Support Files
- `/backup-patient-data.html` - Manual backup/restore tool
- `/migrate-checkins-to-cloud.html` - One-time migration tool
- `/checkin-cloud-sync.js` - Cloud sync system (auto-loaded)