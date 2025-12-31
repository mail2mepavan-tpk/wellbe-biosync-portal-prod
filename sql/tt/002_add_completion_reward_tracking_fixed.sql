-- First, check existing patient_gift_cards schema
-- SELECT column_name, data_type FROM information_schema.columns 
-- WHERE table_name = 'patient_gift_cards';

-- Add completion reward tracking to patients table
ALTER TABLE patients 
ADD COLUMN IF NOT EXISTS tt_completion_reward_issued boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS tt_completion_reward_date timestamptz,
ADD COLUMN IF NOT EXISTS tt_completion_reward_gift_card_id uuid;

-- Add source column to existing patient_gift_cards table if it doesn't exist
ALTER TABLE patient_gift_cards
ADD COLUMN IF NOT EXISTS source text DEFAULT 'manual';

-- Update the source column to be NOT NULL after adding default
ALTER TABLE patient_gift_cards
ALTER COLUMN source SET NOT NULL;

-- Create indexes if they don't exist
CREATE INDEX IF NOT EXISTS idx_patient_gift_cards_patient_id ON patient_gift_cards(patient_id);
CREATE INDEX IF NOT EXISTS idx_patient_gift_cards_source ON patient_gift_cards(source);

-- Verify the changes
-- SELECT column_name, data_type, is_nullable, column_default
-- FROM information_schema.columns 
-- WHERE table_name = 'patients' 
-- AND column_name LIKE 'tt_completion%';