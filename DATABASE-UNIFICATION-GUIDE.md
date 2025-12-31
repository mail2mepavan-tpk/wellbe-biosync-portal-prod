# BioSync and Master Patient Database Unification Guide

## Current Issue
- **Master Patient Database** shows IDs like: `BW-2025-00008`
- **BioSync Reports** shows submission IDs like: `biosync-1754748166535-telban5tj`
- These systems are currently operating independently

## Solution: Run the Integration SQL

The solution already exists! Run this SQL migration file in your Supabase SQL editor:

```sql
/sql/integrate-biosync-with-master.sql
```

## What This Migration Does

1. **Links BioSync to Master Patients**
   - Adds `master_patient_id` column to biosync_reports table
   - Creates automatic patient matching based on email

2. **Automatic Patient Creation**
   - New BioSync submissions automatically create master patient records
   - Uses email to find existing patients or create new ones
   - Generates proper patient IDs (BW-2025-XXXXX format)

3. **Service Tracking**
   - Automatically adds "BioSync Consultation" to patient services
   - Creates notes about BioSync submissions

## After Running the Migration

1. **New Submissions** will automatically:
   - Create a master patient record if one doesn't exist
   - Link to existing patient if email matches
   - Generate proper BW-YYYY-XXXXX patient IDs

2. **Existing Reports** will be linked:
   - Based on email matching
   - All historical data preserved

3. **Both Dashboards** will show:
   - Master Patient Database: All patients with BW-YYYY-XXXXX IDs
   - BioSync Reports: Will show master patient ID under patient name

## Verification Steps

1. Submit a new BioSync form
2. Check Master Patient Database - patient should appear with proper ID
3. Check BioSync Reports - should show both submission ID and patient ID

## Note
The BioSync reports page has been updated to display the master patient ID when available. Once you run the SQL migration, you'll see the unified patient IDs in both systems.