-- Add due date tracking for TT weekly scheduler
ALTER TABLE patients 
ADD COLUMN IF NOT EXISTS tt_next_due_date date;

-- Update existing active patients to have a due date (7 days from now as default)
UPDATE patients 
SET tt_next_due_date = CURRENT_DATE + INTERVAL '7 days'
WHERE tt_enrollment_status = 'active' 
AND tt_next_due_date IS NULL
AND tt_current_week IS NOT NULL
AND tt_current_week < 12;

-- Create index for efficient scheduler queries
CREATE INDEX IF NOT EXISTS idx_patients_tt_due_date ON patients(tt_next_due_date) 
WHERE tt_enrollment_status = 'active';

-- Function to calculate next due date based on enrollment
CREATE OR REPLACE FUNCTION calculate_tt_next_due_date(
  enrollment_date date,
  current_week integer
) RETURNS date AS $$
BEGIN
  -- Calculate weeks elapsed since enrollment
  -- Each week starts 7 days after the previous
  RETURN enrollment_date + ((current_week) * 7);
END;
$$ LANGUAGE plpgsql;

-- Update due dates based on enrollment date if available
UPDATE patients 
SET tt_next_due_date = calculate_tt_next_due_date(
  COALESCE(tt_enrollment_date::date, CURRENT_DATE - (tt_current_week * 7)),
  tt_current_week
)
WHERE tt_enrollment_status = 'active' 
AND tt_current_week IS NOT NULL
AND tt_current_week < 12;