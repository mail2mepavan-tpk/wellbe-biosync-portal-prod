# ANTI-ALZHEIMER'S DOCUMENTATION - PATIENT BALANCES FIX
**Date**: September 27, 2025
**Version**: 3.9.18 (pending update)

## 🚨 CRITICAL ISSUE FIXED: Patient Balances Page

### Problem Summary
1. **Initial Issue**: Patient balances page at `/staff/patient-balances.html` showed 0 patients and $0.00 total
2. **User Report**: SQL query showed 3 appointments with $450 total balance, but dashboard showed nothing
3. **Root Cause**: Page was querying wrong table (`patient_check_ins` instead of `appointments`)
4. **Secondary Issue**: `balance_due` column didn't exist in `patient_check_ins` table
5. **Tertiary Issue**: `patient_name` column didn't exist in `appointments` table

### Timeline of Fix
1. **First attempt**: Updated page to query `patient_check_ins` table → ERROR: column doesn't exist
2. **Second attempt**: Changed to query `appointments` table → SUCCESS: showed balance
3. **Third issue**: Showed "Unknown Patient" instead of actual names
4. **Final fix**: Added `patient_name` column and populated from `master_patients`

### Files Modified
```
/staff/patient-balances.html
- Changed from patient_check_ins to appointments table
- Added multiple fallbacks for patient name fields
- Enhanced master_patients lookup to build names from first + last
- Removed debug console.log statements

/sql/fix-appointments-add-patient-name.sql
- Adds patient_name column to appointments
- Populates from master_patients (first_name + last_name)
- Shows results for verification

/sql/check-appointments-structure.sql
- Diagnostic to check table columns
- Shows sample data from both tables
```

### SQL Scripts to Run (IN ORDER)
```sql
-- 1. Add patient_name column
ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS patient_name VARCHAR(255);

-- 2. Populate patient names
UPDATE appointments a
SET patient_name = TRIM(CONCAT(COALESCE(mp.first_name, ''), ' ', COALESCE(mp.last_name, '')))
FROM master_patients mp
WHERE a.patient_id = mp.id
  AND a.balance_due > 0
  AND (a.patient_name IS NULL OR a.patient_name = '');
```

### Key Learnings
1. **Balance data is in `appointments` table**, not `patient_check_ins`
2. **Master patients uses `first_name` + `last_name`**, not `patient_name`
3. **Patient IDs are UUIDs**, not the BWB-style IDs
4. **Always check column existence** before querying

### Test Results
- Shows "SILVIO cozzetto" with $250 balance ($150 + $100)
- All filtering and sorting works correctly
- Export CSV functionality intact

### If This Breaks Again
1. Check which table has `balance_due` data: `appointments` or `patient_check_ins`
2. Verify columns exist before querying
3. Master patients ID format: UUID like `221ca795-d1f6-469c-a58e-7dfe69e9ec99`
4. Build names from first_name + last_name if patient_name doesn't exist

### Backup Location
`/backups/patient-balances-fix-20250927-*/`