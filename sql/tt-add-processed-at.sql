-- Add processed_at column to tt_intakes if it doesn't exist
-- This tracks when the intake was processed (plan generated, emails sent, etc.)

ALTER TABLE tt_intakes 
ADD COLUMN IF NOT EXISTS processed_at TIMESTAMP WITH TIME ZONE;

-- Add index for processed intakes
CREATE INDEX IF NOT EXISTS idx_tt_intakes_processed_at 
ON tt_intakes(processed_at) 
WHERE processed_at IS NOT NULL;

-- Update existing completed intakes to have processed_at = updated_at
UPDATE tt_intakes 
SET processed_at = updated_at 
WHERE processing_status IN ('completed', 'completed_no_plan') 
AND processed_at IS NULL;