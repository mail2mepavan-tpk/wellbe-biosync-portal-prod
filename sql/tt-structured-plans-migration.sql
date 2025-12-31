-- Total Transformation Structured Plans Enhancement
-- This migration is ADDITIVE ONLY - no existing data or schema is modified
-- Date: 2025-08-16

-- 1. Expand tt_intakes table with new columns (additive only)
ALTER TABLE public.tt_intakes
  ADD COLUMN IF NOT EXISTS wake_time TIME,
  ADD COLUMN IF NOT EXISTS bed_time TIME,
  ADD COLUMN IF NOT EXISTS work_schedule JSONB,             -- e.g. { "days":[ "Mon","Wed","Fri" ], "start":"10:00", "end":"19:00" }
  ADD COLUMN IF NOT EXISTS workout_location TEXT,           -- "Powerhouse Gym", "Home", etc.
  ADD COLUMN IF NOT EXISTS meal_prep_preference TEXT,       -- minimal | moderate | extensive
  ADD COLUMN IF NOT EXISTS dietary_preference TEXT;         -- keto | carnivore | vegan | vegetarian | mediterranean

-- Add check constraints for valid enum values
ALTER TABLE public.tt_intakes
  ADD CONSTRAINT check_meal_prep_preference 
    CHECK (meal_prep_preference IN ('minimal', 'moderate', 'extensive') OR meal_prep_preference IS NULL),
  ADD CONSTRAINT check_dietary_preference
    CHECK (dietary_preference IN ('keto', 'carnivore', 'vegan', 'vegetarian', 'mediterranean') OR dietary_preference IS NULL);

-- 2. Create structured plan container table (1 row per patient-week)
CREATE TABLE IF NOT EXISTS public.tt_structured_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.master_patients(id) ON DELETE CASCADE,
  week_number INT NOT NULL CHECK (week_number BETWEEN 1 AND 12),
  lab_date DATE,
  bloodwork_insights JSONB,      -- { "findings":[...], "recommendations":[...] }
  daily_structure JSONB,         -- wake/bed/meals windows/work blocks
  peptide_rotation JSONB,        -- day-by-day AM/PM with mg + mL draw
  meal_structure JSONB,          -- diet type, prep level, Meal1..Meal4 + snack
  supplement_schedule JSONB,     -- timed list with doses
  workout_plan JSONB,            -- split, days, place, session length, style
  evening_routine JSONB,         -- red glasses timing, screen cutoff, breathwork
  grocery_list JSONB,            -- grouped by store section
  supplement_glossary JSONB,     -- key-> short definition
  weekly_assessment_form JSONB,  -- questions config
  html_render TEXT,              -- cached final HTML for Netlify export
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by TEXT,               -- staff member who generated
  version INT DEFAULT 1,         -- for versioning if plan is regenerated
  is_current BOOLEAN DEFAULT TRUE,
  UNIQUE(patient_id, week_number, version)
);

-- Create indexes for performance
CREATE INDEX idx_tt_structured_plans_patient_week ON public.tt_structured_plans(patient_id, week_number);
CREATE INDEX idx_tt_structured_plans_current ON public.tt_structured_plans(patient_id, is_current) WHERE is_current = TRUE;

-- 3. Add RLS policies for security
ALTER TABLE public.tt_structured_plans ENABLE ROW LEVEL SECURITY;

-- Allow staff to view all plans
CREATE POLICY "Staff can view all structured plans" ON public.tt_structured_plans
  FOR SELECT
  USING (true);

-- Allow staff to create plans
CREATE POLICY "Staff can create structured plans" ON public.tt_structured_plans
  FOR INSERT
  WITH CHECK (true);

-- Allow staff to update plans
CREATE POLICY "Staff can update structured plans" ON public.tt_structured_plans
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

-- 4. Create function to ensure only one current plan per patient-week
CREATE OR REPLACE FUNCTION ensure_single_current_plan()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.is_current = TRUE THEN
    -- Set all other versions for this patient-week to not current
    UPDATE public.tt_structured_plans
    SET is_current = FALSE
    WHERE patient_id = NEW.patient_id 
      AND week_number = NEW.week_number
      AND id != NEW.id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER ensure_single_current_plan_trigger
  AFTER INSERT OR UPDATE OF is_current ON public.tt_structured_plans
  FOR EACH ROW
  EXECUTE FUNCTION ensure_single_current_plan();

-- 5. Add audit logging for plan generation
CREATE TABLE IF NOT EXISTS public.tt_plan_generation_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID REFERENCES public.master_patients(id),
  week_number INT,
  action TEXT NOT NULL,
  details JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  created_by TEXT
);

-- 6. Grant permissions
GRANT ALL ON public.tt_structured_plans TO authenticated;
GRANT ALL ON public.tt_plan_generation_log TO authenticated;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;