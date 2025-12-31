-- Add gender column to master_patients table
-- This is needed for Total Transformation intake form submission
-- Date: August 17, 2025

-- Add the gender column
ALTER TABLE public.master_patients 
ADD COLUMN IF NOT EXISTS gender TEXT;

-- Add comment for documentation
COMMENT ON COLUMN public.master_patients.gender IS 'Patient gender - collected from TT intake form';

-- Verify the column was added
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE 
  table_schema = 'public' 
  AND table_name = 'master_patients'
  AND column_name = 'gender';