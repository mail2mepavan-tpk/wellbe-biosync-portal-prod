-- ROLLBACK SCRIPT FOR MASTER PATIENT LABS
-- Date: January 4, 2025
-- Purpose: Remove labs feature if needed

-- IMPORTANT: This will DELETE all lab data. Export first if you need to keep it!

-- Step 1: Drop the trigger
DROP TRIGGER IF EXISTS update_master_patient_labs_updated_at ON master_patient_labs;

-- Step 2: Drop the function
DROP FUNCTION IF EXISTS update_master_patient_labs_updated_at();

-- Step 3: Drop policies
DROP POLICY IF EXISTS "Users can view patient labs" ON master_patient_labs;
DROP POLICY IF EXISTS "Users can manage patient labs" ON master_patient_labs;

-- Step 4: Drop indexes
DROP INDEX IF EXISTS idx_patient_labs_patient_id;
DROP INDEX IF EXISTS idx_patient_labs_lab_date;
DROP INDEX IF EXISTS idx_patient_labs_dr_bio_session;
DROP INDEX IF EXISTS idx_patient_labs_created_at;

-- Step 5: Drop the table (CASCADE will remove any dependencies)
DROP TABLE IF EXISTS master_patient_labs CASCADE;

-- Verification - should return 0 rows
SELECT COUNT(*) as should_be_zero
FROM information_schema.tables
WHERE table_name = 'master_patient_labs';

-- Note: After running this SQL, you'll also need to:
-- 1. Revert git changes to remove UI modifications
-- 2. Delete any uploaded lab files from storage (if needed)