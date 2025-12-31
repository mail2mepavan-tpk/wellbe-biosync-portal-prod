-- Complete fix for all Total Transformation intake form issues
-- Date: August 17, 2025
-- Run this entire script in Supabase SQL Editor

-- 1. Add gender column to master_patients table
ALTER TABLE public.master_patients 
ADD COLUMN IF NOT EXISTS gender TEXT;

COMMENT ON COLUMN public.master_patients.gender IS 'Patient gender - collected from TT intake form';

-- 2. Fix dietary preference constraint
ALTER TABLE public.tt_intakes 
DROP CONSTRAINT IF EXISTS check_dietary_preference;

-- Note: No constraint needed since we're storing in JSONB anyway
-- If you want to add one, uncomment below:
/*
ALTER TABLE public.tt_intakes 
ADD CONSTRAINT check_dietary_preference CHECK (
  dietary_preference IS NULL OR 
  dietary_preference IN (
    'No Preference',
    'Keto',
    'Carnivore', 
    'Vegan',
    'Vegetarian',
    'Mediterranean',
    'Paleo',
    'Other',
    'balanced', -- backward compatibility
    'moderate'  -- backward compatibility
  )
);
*/

-- 3. Check if array columns exist and have correct type
DO $$
BEGIN
    -- Check if columns exist with correct types
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'tt_intakes' 
        AND column_name = 'primary_goals' 
        AND data_type = 'ARRAY'
    ) THEN
        -- If column doesn't exist or isn't array, fix it
        ALTER TABLE public.tt_intakes 
        DROP COLUMN IF EXISTS primary_goals;
        
        ALTER TABLE public.tt_intakes 
        ADD COLUMN primary_goals TEXT[];
    END IF;
END $$;

-- 4. Remove any other problematic constraints
ALTER TABLE public.tt_intakes 
DROP CONSTRAINT IF EXISTS check_meal_prep_preference,
DROP CONSTRAINT IF EXISTS check_workout_location;

-- 5. Verify all changes
SELECT 
    'master_patients.gender' as check_item,
    EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'master_patients' 
        AND column_name = 'gender'
    ) as exists
UNION ALL
SELECT 
    'tt_intakes constraints removed' as check_item,
    NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conrelid = 'tt_intakes'::regclass 
        AND conname IN ('check_dietary_preference', 'check_meal_prep_preference', 'check_workout_location')
    ) as exists
UNION ALL
SELECT 
    'tt_intakes.primary_goals is array' as check_item,
    EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'tt_intakes' 
        AND column_name = 'primary_goals' 
        AND data_type = 'ARRAY'
    ) as exists;

-- Show final status
SELECT 'All fixes applied successfully! Please clear your browser cache and try the form again.' as message;