-- QUICK FIX: Add missing check_in_time column to existing table
-- Run this if you don't want to drop/recreate the entire database

-- 1. Add check_in_time column if it doesn't exist
ALTER TABLE public.patient_check_ins 
ADD COLUMN IF NOT EXISTS check_in_time TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- 2. Check if we need to fix the patient_id issue
-- First, let's see what columns exist in master_patients
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'master_patients' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- 3. If patient_id doesn't exist but client_id does, add patient_id
ALTER TABLE public.master_patients 
ADD COLUMN IF NOT EXISTS patient_id TEXT UNIQUE;

-- 4. If address doesn't exist, add it
ALTER TABLE public.master_patients 
ADD COLUMN IF NOT EXISTS address TEXT;

-- 5. Update any existing records to have a patient_id if they don't
UPDATE public.master_patients 
SET patient_id = 'BW-TEST-' || UPPER(SUBSTRING(id::text, 1, 8))
WHERE patient_id IS NULL;

-- 6. Show what we have now
SELECT 
    'master_patients columns' as table_info,
    string_agg(column_name, ', ') as columns
FROM information_schema.columns 
WHERE table_name = 'master_patients' 
AND table_schema = 'public'
UNION ALL
SELECT 
    'patient_check_ins columns' as table_info,
    string_agg(column_name, ', ') as columns
FROM information_schema.columns 
WHERE table_name = 'patient_check_ins' 
AND table_schema = 'public';

-- Success message
SELECT 'Quick fix applied!' as status;