-- Fix master_patients table constraints for Dr. Bio integration
-- Date: September 2025

-- 1. Add date_of_birth column if missing
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'master_patients'
        AND column_name = 'date_of_birth'
    ) THEN
        ALTER TABLE master_patients ADD COLUMN date_of_birth DATE;
        COMMENT ON COLUMN master_patients.date_of_birth IS 'Patient date of birth for age calculations and identification';
        RAISE NOTICE 'Added date_of_birth column to master_patients table';
    END IF;
END $$;

-- 2. Check and add email lowercase constraint if missing
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'master_patients_email_lower_chk'
    ) THEN
        ALTER TABLE master_patients 
        ADD CONSTRAINT master_patients_email_lower_chk 
        CHECK (email = LOWER(email));
        RAISE NOTICE 'Added email lowercase constraint to master_patients table';
    END IF;
END $$;

-- 3. Make email and phone nullable for flexibility
ALTER TABLE master_patients ALTER COLUMN email DROP NOT NULL;
ALTER TABLE master_patients ALTER COLUMN phone DROP NOT NULL;

-- 4. Add default values for required fields that might be missing
ALTER TABLE master_patients ALTER COLUMN email SET DEFAULT '';
ALTER TABLE master_patients ALTER COLUMN phone SET DEFAULT '0000000000';

-- 5. Verify table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_name = 'master_patients'
AND column_name IN ('email', 'phone', 'date_of_birth', 'first_name', 'last_name')
ORDER BY ordinal_position;

-- 6. Check constraints
SELECT 
    conname as constraint_name,
    contype as constraint_type,
    pg_get_constraintdef(oid) as definition
FROM pg_constraint
WHERE conrelid = 'master_patients'::regclass
AND conname LIKE '%email%';

-- 7. Check indexes
SELECT 
    indexname,
    indexdef
FROM pg_indexes
WHERE tablename = 'master_patients'
AND indexdef LIKE '%email%';