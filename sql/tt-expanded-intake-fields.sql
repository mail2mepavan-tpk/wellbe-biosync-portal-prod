-- Total Transformation Expanded Intake Fields Migration
-- This migration adds all the new fields from the comprehensive intake form
-- Date: 2025-08-17

-- Add new columns to tt_intakes table for all the additional fields
-- Note: We're storing most data in the form_data JSONB column, but adding specific columns
-- for fields that need to be queried or have special constraints

ALTER TABLE public.tt_intakes
  -- Emergency Contact Information
  ADD COLUMN IF NOT EXISTS emergency_contact_name TEXT,
  ADD COLUMN IF NOT EXISTS emergency_contact_phone TEXT,
  
  -- Work & Goals
  ADD COLUMN IF NOT EXISTS occupation TEXT,
  ADD COLUMN IF NOT EXISTS company_name TEXT,
  
  -- Communication Preferences  
  ADD COLUMN IF NOT EXISTS preferred_communication TEXT CHECK (preferred_communication IN ('Email', 'Phone', 'Text', 'In-Person') OR preferred_communication IS NULL),
  
  -- Health History
  ADD COLUMN IF NOT EXISTS overall_health_rating TEXT CHECK (overall_health_rating IN ('Excellent', 'Very Good', 'Good', 'Fair', 'Poor') OR overall_health_rating IS NULL),
  ADD COLUMN IF NOT EXISTS current_stress_level INTEGER CHECK (current_stress_level BETWEEN 1 AND 10 OR current_stress_level IS NULL),
  ADD COLUMN IF NOT EXISTS pregnancy_status TEXT CHECK (pregnancy_status IN ('Not Applicable', 'Not Pregnant', 'Pregnant', 'Trying to Conceive', 'Postpartum') OR pregnancy_status IS NULL),
  
  -- Sleep & Recovery
  ADD COLUMN IF NOT EXISTS average_hours_sleep TEXT,
  ADD COLUMN IF NOT EXISTS times_waking_per_night TEXT,
  ADD COLUMN IF NOT EXISTS sleep_quality TEXT CHECK (sleep_quality IN ('Excellent', 'Good', 'Fair', 'Poor', 'Very Poor') OR sleep_quality IS NULL),
  
  -- Lifestyle Habits
  ADD COLUMN IF NOT EXISTS smoking_tobacco TEXT CHECK (smoking_tobacco IN ('Never', 'Former', 'Current') OR smoking_tobacco IS NULL),
  ADD COLUMN IF NOT EXISTS alcohol_consumption TEXT CHECK (alcohol_consumption IN ('Never', 'Rarely', 'Occasionally', 'Regularly', 'Daily') OR alcohol_consumption IS NULL),
  
  -- Nutrition
  ADD COLUMN IF NOT EXISTS current_diet_rating TEXT CHECK (current_diet_rating IN ('Excellent', 'Good', 'Fair', 'Poor', 'Very Poor') OR current_diet_rating IS NULL),
  ADD COLUMN IF NOT EXISTS meals_per_day TEXT,
  
  -- Fitness
  ADD COLUMN IF NOT EXISTS current_fitness_level TEXT CHECK (current_fitness_level IN ('Sedentary', 'Beginner', 'Intermediate', 'Advanced', 'Athletic') OR current_fitness_level IS NULL),
  
  -- Mental Well-being
  ADD COLUMN IF NOT EXISTS open_to_stress_techniques TEXT CHECK (open_to_stress_techniques IN ('Very Open', 'Open', 'Neutral', 'Hesitant', 'Not Open') OR open_to_stress_techniques IS NULL),
  
  -- Signature
  ADD COLUMN IF NOT EXISTS full_legal_name TEXT,
  ADD COLUMN IF NOT EXISTS signature_timestamp TIMESTAMP WITH TIME ZONE;

-- Add indexes for commonly queried fields
CREATE INDEX IF NOT EXISTS idx_tt_intakes_stress_level ON public.tt_intakes(current_stress_level);
CREATE INDEX IF NOT EXISTS idx_tt_intakes_health_rating ON public.tt_intakes(overall_health_rating);
CREATE INDEX IF NOT EXISTS idx_tt_intakes_fitness_level ON public.tt_intakes(current_fitness_level);

-- Add a comment to document the comprehensive form data storage
COMMENT ON COLUMN public.tt_intakes.form_data IS 'Complete form submission data in JSONB format. Contains all form fields including:
- Basic Information (date, heard_about_us, gender_at_birth, address2)
- Emergency Contact (stored in dedicated columns)
- Work & Goals (work_schedule_description, overall_goals, primary_reason)
- Motivation & Mindset (followed_plans_before, what_makes_plan_helpful, what_motivates, etc.)
- Communication Preferences (checkin_frequency)
- Health History (specific_areas_focus, level_of_support, chronic_conditions, surgeries_hospitalizations, pain_discomfort, medical_diagnoses, recent_bloodwork)
- Medications/Supplements (stored in existing columns plus peptide_use)
- Sleep & Recovery (morning_routine, evening_routine, shower_preference)
- Lifestyle (commute times, typical_daily_diet, preferred_diet, favorite_foods, foods_disliked, etc.)
- Fitness (exercise details, workout preferences, barriers, recovery_routine)
- Hormone/Metabolic (hormone_symptoms, hormone_therapy, thyroid_adrenal_imbalances)
- Mental Well-being (current state, stressors, history, techniques, triggers, support_system)
- Logistics (financial_constraints, accessibility_needs)
- Other Information';

-- Update the weekly followup table to store the new fields
ALTER TABLE public.tt_weekly_followups
  ADD COLUMN IF NOT EXISTS full_legal_name TEXT,
  ADD COLUMN IF NOT EXISTS signature_timestamp TIMESTAMP WITH TIME ZONE,
  ADD COLUMN IF NOT EXISTS want_changes TEXT CHECK (want_changes IN ('Yes', 'No') OR want_changes IS NULL);

-- Add comment for weekly followup form data
COMMENT ON COLUMN public.tt_weekly_followups.form_data IS 'Complete weekly follow-up form submission including:
- Basic Information (all contact details, address)
- Week feedback (how_was_week, want_changes)
- If changes requested: challenges, liked_least, liked_most, want_to_change, routine_easy, symptom_changes, food_plan_easy, complete_workouts, structure_preference, other_information
- Electronic signature and consent';

-- Create a view for easier reporting on key intake metrics
CREATE OR REPLACE VIEW tt_intake_metrics AS
SELECT 
    i.id,
    i.patient_id,
    p.first_name,
    p.last_name,
    i.created_at,
    i.overall_health_rating,
    i.current_stress_level,
    i.sleep_quality,
    i.current_fitness_level,
    i.current_diet_rating,
    i.smoking_tobacco,
    i.alcohol_consumption,
    i.form_data->>'primary_goals' as primary_goals,
    i.form_data->>'heard_about_us' as referral_source,
    i.processing_status
FROM tt_intakes i
JOIN master_patients p ON i.patient_id = p.id
WHERE i.is_current_version = true;

-- Grant appropriate permissions
GRANT SELECT ON tt_intake_metrics TO authenticated;

-- Update RLS policies to include new fields
-- The existing policies should already cover these new columns since they're part of the same table