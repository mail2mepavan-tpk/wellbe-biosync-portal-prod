# Production Check-in System Deployment Checklist

## Pre-Deployment Verification ✅
- [x] Test system working successfully
- [x] Phone formatting working (XXX-XXX-XXXX)
- [x] Names converting to UPPERCASE
- [x] All core fields saving correctly
- [x] Backup created at: backups/pre-checkin-production-20251012-162634/

## Changes to Deploy

### 1. Update Production Check-in Page
The main updates from test system:
- Added `formatPhoneNumber()` function
- Updated phone fields to use formatting
- Added `is_new_patient` boolean field
- Removed `waitTime` and `acknowledgedBy` (temporarily due to schema issues)

### 2. Database Schema Updates Needed
Run these in PRODUCTION Supabase (if columns don't exist):
```sql
-- Check what columns exist first
SELECT column_name 
FROM information_schema.columns 
WHERE table_name = 'patient_check_ins';

-- Add any missing columns
ALTER TABLE patient_check_ins
ADD COLUMN IF NOT EXISTS is_new_patient BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS services TEXT[],
ADD COLUMN IF NOT EXISTS appointment_id UUID DEFAULT gen_random_uuid();
```

### 3. Files to Update in Production
1. **Main check-in page** (patient-checkin.html or similar)
2. **Any JS files** that save check-in data
3. **Front desk dashboard** (should already handle new fields)

## Deployment Steps

1. **Find production check-in file**
   - Look for patient-checkin.html or kiosk files
   - Identify current production check-in system

2. **Apply same changes as test**:
   - Add formatPhoneNumber function
   - Update phone fields to use formatting
   - Add is_new_patient field
   - Ensure name converts to UPPERCASE

3. **Test in production**
   - Do a test check-in
   - Verify data saves correctly
   - Check front desk dashboard displays properly

## Rollback Plan
If issues occur:
```bash
# Restore from backup
cp -r backups/pre-checkin-production-20251012-162634/* .
git add -A && git commit -m "Rollback check-in changes" && git push
```

## Success Criteria
- [ ] Check-ins save without errors
- [ ] Phone shows as XXX-XXX-XXXX
- [ ] Names display in UPPERCASE
- [ ] Front desk dashboard shows all data
- [ ] Accounting export works properly