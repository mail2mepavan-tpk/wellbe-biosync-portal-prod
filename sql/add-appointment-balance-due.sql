-- Add balance_due column to appointments table for quick reference
ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS balance_due DECIMAL(10,2) DEFAULT 0;

-- Add comment to document the field
COMMENT ON COLUMN appointments.balance_due IS 'Outstanding balance due for this appointment';

-- Add index for faster queries on unpaid appointments
CREATE INDEX IF NOT EXISTS idx_appointments_balance_due ON appointments(balance_due) WHERE balance_due > 0;