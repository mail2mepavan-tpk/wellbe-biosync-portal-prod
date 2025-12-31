# Patient Check-ins Migration to Supabase Cloud

## 🚀 Overview
This guide helps you migrate the patient check-in system from localStorage to Supabase cloud storage, ensuring check-ins sync across all devices and locations.

## 📋 Migration Steps

### Step 1: Create the Database Tables
1. Go to your Supabase dashboard
2. Navigate to the SQL Editor
3. Copy and paste the contents of `supabase-patient-checkins.sql`
4. Click "Run" to create the tables

### Step 2: Update Environment Variables
Add these to your Netlify environment variables:
- `SUPABASE_NOTES_URL` - Your Supabase project URL
- `SUPABASE_NOTES_ANON_KEY` - Your Supabase anon key

### Step 3: Deploy the New Files
The following files have been created/updated:
- `patient-checkins-cloud-backup.js` - Cloud sync functionality
- `patient-checkin-supabase.html` - Updated check-in kiosk
- `supabase-patient-checkins.sql` - Database schema

### Step 4: Test the Migration
1. Open `patient-checkin-supabase.html` in your browser
2. Check the sync status indicator (bottom right)
3. Create a test check-in
4. Verify it appears in Supabase dashboard

## 🔄 Data Migration
The system automatically migrates existing localStorage check-ins on first run:
- Preserves all existing check-in data
- Converts to Supabase schema format
- Marks as migrated to prevent duplicates

## 🛡️ Fallback System
If Supabase is unavailable:
- Check-ins save to localStorage
- Automatic sync when connection restored
- No data loss during outages

## 📊 Benefits
- ✅ Real-time sync across all devices
- ✅ Multi-location support (Birmingham, Berkley, UWM)
- ✅ Automatic backups to cloud
- ✅ Historical data archiving
- ✅ Export capabilities
- ✅ Zero data loss guarantee

## 🔍 Monitoring
Check sync status:
- Green cloud icon = Connected to cloud
- Yellow spinning icon = Syncing
- Red cloud icon = Using local storage

## 🚨 Troubleshooting
If check-ins aren't syncing:
1. Verify Supabase credentials in Netlify
2. Check browser console for errors
3. Clear browser cache
4. Test in incognito window

## 📱 Front Desk Dashboard Updates
The front desk dashboard will also need updating to read from Supabase. The cloud backup system provides methods for:
- `getTodaysCheckins()` - Get all today's check-ins
- `updateStatus()` - Update patient status
- `deleteCheckin()` - Soft delete check-ins
- `archiveOldCheckins()` - Archive old data

## 🎯 Next Steps
1. Run the SQL script in Supabase
2. Test the new check-in system
3. Update front desk dashboard to use Supabase
4. Monitor for 24 hours before full deployment
5. Remove old localStorage-only version