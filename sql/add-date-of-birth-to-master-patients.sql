-- Add date_of_birth column to master_patients table if it doesn't exist
-- Required for Dr. Bio patient creation
-- Date: September 2025

-- Check if column exists and add it if not
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM information_schema.columns
        WHERE table_name = 'master_patients'
        AND column_name = 'date_of_birth'
    ) THEN
        ALTER TABLE master_patients ADD COLUMN date_of_birth DATE;
        
        -- Add comment
        COMMENT ON COLUMN master_patients.date_of_birth IS 'Patient date of birth for age calculations and identification';
        
        RAISE NOTICE 'Added date_of_birth column to master_patients table';
    ELSE
        RAISE NOTICE 'date_of_birth column already exists in master_patients table';
    END IF;
END $$;

-- Verify the column was added
SELECT 
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'master_patients'
AND column_name = 'date_of_birth';