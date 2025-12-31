-- Add payment fields to appointments table
-- These fields will track payment information for each appointment

-- Add payment method column
ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50);

-- Add payment status column
ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS payment_status VARCHAR(20) DEFAULT 'pending';

-- Add payment amount column
ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS payment_amount DECIMAL(10,2);

-- Add payment date column
ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS payment_date TIMESTAMP WITH TIME ZONE;

-- Add payment notes column
ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS payment_notes TEXT;

-- Add who processed the payment
ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS payment_processed_by VARCHAR(255);

-- Add status timestamp columns if they don't exist
ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS status_updated_at TIMESTAMP WITH TIME ZONE;

ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS status_updated_by VARCHAR(255);

-- Add index on payment status for faster queries
CREATE INDEX IF NOT EXISTS idx_appointments_payment_status ON appointments(payment_status);

-- Add index on appointment status for faster queries
CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);

-- Add comment to document the payment methods
COMMENT ON COLUMN appointments.payment_method IS 'Payment method used: credit_card, cash, check, insurance, gift_card, care_credit, hsa, fsa, etc.';
COMMENT ON COLUMN appointments.payment_status IS 'Payment status: pending, paid, partial, refunded, waived';
COMMENT ON COLUMN appointments.payment_amount IS 'Amount paid for this appointment';
COMMENT ON COLUMN appointments.payment_date IS 'Date when payment was received';
COMMENT ON COLUMN appointments.payment_notes IS 'Any notes about the payment';
COMMENT ON COLUMN appointments.payment_processed_by IS 'Staff member who processed the payment';