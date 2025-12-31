-- Add completion reward tracking to patients table
ALTER TABLE patients 
ADD COLUMN IF NOT EXISTS tt_completion_reward_issued boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS tt_completion_reward_date timestamptz,
ADD COLUMN IF NOT EXISTS tt_completion_reward_gift_card_id uuid;

-- Create patient_gift_cards junction table if not exists
CREATE TABLE IF NOT EXISTS patient_gift_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  gift_card_id uuid NOT NULL REFERENCES gift_cards(id) ON DELETE CASCADE,
  source text NOT NULL, -- 'tt_completion', 'purchase', 'referral', etc.
  issued_at timestamptz DEFAULT now(),
  issued_by text,
  notes text,
  UNIQUE(patient_id, gift_card_id)
);

-- Create index for quick lookups
CREATE INDEX IF NOT EXISTS idx_patient_gift_cards_patient_id ON patient_gift_cards(patient_id);
CREATE INDEX IF NOT EXISTS idx_patient_gift_cards_source ON patient_gift_cards(source);

-- Add QR code type for TT completion
-- (Assuming qr_codes table exists, just documenting the qr_type we use)
-- qr_type: 'gift_card_tt_completion'