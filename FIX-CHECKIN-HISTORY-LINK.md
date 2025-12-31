# Fix for Check-in History Not Showing in Master Patient Database

## Problem
Check-ins from the enhanced check-in system (Berkeley, Birmingham, UWM) are not appearing in the master patient database check-in history section.

## Root Cause
The check-ins are being saved to `patient_checkins` table but the `master_patient_id` field is not being properly linked. The master patient database queries check-ins using:
```sql
SELECT * FROM patient_checkins WHERE master_patient_id = [patient_id]
```

If `master_patient_id` is NULL, the check-ins won't appear in the patient's history.

## Diagnostic Tool
Created `/diagnose-checkin-history.html` which:
1. Shows today's check-ins and their link status
2. Searches for specific patients (like Silvio) and shows linked/unlinked check-ins
3. Provides statistics on how many check-ins are properly linked
4. Has an auto-fix button to link check-ins by phone number matching

## How to Use the Diagnostic Tool
1. Go to: `/diagnose-checkin-history.html`
2. Click "Check Today's Check-ins" to see link status
3. Click "Check Silvio's Check-ins" to see his specific data
4. Click "Check Patient Links" to see overall statistics
5. Click "Auto-Fix Missing Links" to attempt automatic linking by phone

## Manual Fix Process
If check-ins are missing from patient history:
1. Use the diagnostic tool to identify unlinked check-ins
2. Run the auto-fix to link by phone number
3. For check-ins that can't be auto-fixed, manually update in Supabase:
   ```sql
   UPDATE patient_checkins 
   SET master_patient_id = '[patient_uuid]'
   WHERE name ILIKE '%patient_name%' 
   AND master_patient_id IS NULL;
   ```

## Long-term Solution
The enhanced check-in system needs to:
1. Look up the master patient by phone when checking in
2. Set the `master_patient_id` field during check-in
3. Create a master patient record if one doesn't exist

## Files Involved
- `/staff/master-patient-database.html` - Shows check-in history (line 3592-3670)
- `/dropbox-style-sync.js` - Handles check-in sync (has master_patient_id logic)
- `/patient-checkin-enhanced.html` - The check-in kiosk that needs to set master_patient_id