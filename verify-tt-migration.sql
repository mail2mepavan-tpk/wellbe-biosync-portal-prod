-- 1. Check if new columns were added to tt_intakes
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name='tt_intakes' 
AND column_name IN ('wake_time','bed_time','work_schedule','workout_location','meal_prep_preference','dietary_preference');

-- 2. Check if audit log table exists
SELECT EXISTS (
  SELECT FROM information_schema.tables 
  WHERE table_schema = 'public' 
  AND table_name = 'tt_plan_generation_log'
);

-- 3. Check RLS status
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'tt_structured_plans';

-- 4. Check constraints
SELECT constraint_name 
FROM information_schema.table_constraints 
WHERE table_name = 'tt_intakes' 
AND constraint_name IN ('check_meal_prep_preference', 'check_dietary_preference');
