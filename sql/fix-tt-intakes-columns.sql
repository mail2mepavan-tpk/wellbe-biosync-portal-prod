-- Fix tt_intakes table structure
-- Add missing columns that are expected by the system

-- Check what columns currently exist
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'tt_intakes'
ORDER BY ordinal_position;

-- Add missing columns if they don't exist
ALTER TABLE public.tt_intakes
  ADD COLUMN IF NOT EXISTS height INTEGER,
  ADD COLUMN IF NOT EXISTS weight INTEGER,
  ADD COLUMN IF NOT EXISTS body_fat_percentage NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS primary_goals JSONB,
  ADD COLUMN IF NOT EXISTS medical_conditions TEXT,
  ADD COLUMN IF NOT EXISTS current_medications TEXT,
  ADD COLUMN IF NOT EXISTS allergies TEXT,
  ADD COLUMN IF NOT EXISTS lifestyle_notes TEXT,
  ADD COLUMN IF NOT EXISTS specific_concerns TEXT;

-- Now insert the test patient intake
INSERT INTO tt_intakes (
    patient_id,
    wake_time,
    bed_time,
    work_schedule,
    workout_location,
    meal_prep_preference,
    dietary_preference,
    height,
    weight,
    primary_goals,
    medical_conditions,
    current_medications,
    allergies,
    lifestyle_notes
) VALUES (
    '55c3850c-8f71-4ecb-b860-697d2bdd8054',  -- Your test patient UUID
    '06:30',
    '22:00',
    '{"days": ["Mon","Tue","Wed","Thu","Fri"], "start": "09:00", "end": "17:30"}',
    'Home',
    'minimal',
    'keto',
    70,
    180,
    '["weight_loss", "energy_improvement", "mental_clarity"]',
    'None',
    'None',
    'None',
    'Test patient for Total Transformation system verification'
) ON CONFLICT (patient_id) DO UPDATE
SET 
    wake_time = EXCLUDED.wake_time,
    bed_time = EXCLUDED.bed_time,
    dietary_preference = EXCLUDED.dietary_preference,
    updated_at = NOW();

-- Verify the data
SELECT * FROM tt_intakes WHERE patient_id = '55c3850c-8f71-4ecb-b860-697d2bdd8054';