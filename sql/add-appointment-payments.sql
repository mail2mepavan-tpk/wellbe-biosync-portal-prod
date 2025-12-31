-- Add payment tracking columns to patient_check_ins table
ALTER TABLE patient_check_ins 
ADD COLUMN IF NOT EXISTS payment_status VARCHAR(50) DEFAULT 'unpaid',
ADD COLUMN IF NOT EXISTS payment_amount DECIMAL(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS payment_method VARCHAR(50),
ADD COLUMN IF NOT EXISTS payment_date TIMESTAMP,
ADD COLUMN IF NOT EXISTS payment_reference VARCHAR(255),
ADD COLUMN IF NOT EXISTS balance_due DECIMAL(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS insurance_payment DECIMAL(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS insurance_payment_date TIMESTAMP,
ADD COLUMN IF NOT EXISTS insurance_reference VARCHAR(255),
ADD COLUMN IF NOT EXISTS copay_amount DECIMAL(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS deductible_amount DECIMAL(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS total_service_cost DECIMAL(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS payment_notes TEXT,
ADD COLUMN IF NOT EXISTS payment_recorded_by VARCHAR(100),
ADD COLUMN IF NOT EXISTS payment_recorded_at TIMESTAMP;

-- Create payment_transactions table to track all payments (including partial payments)
CREATE TABLE IF NOT EXISTS payment_transactions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID REFERENCES master_patients(id) ON DELETE CASCADE,
    checkin_id UUID REFERENCES patient_check_ins(id) ON DELETE CASCADE,
    transaction_date TIMESTAMP DEFAULT NOW(),
    payment_amount DECIMAL(10,2) NOT NULL,
    payment_method VARCHAR(50) NOT NULL,
    payment_type VARCHAR(50) DEFAULT 'patient', -- patient, insurance, adjustment
    reference_number VARCHAR(255),
    notes TEXT,
    recorded_by VARCHAR(100),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_payment_transactions_patient_id ON payment_transactions(patient_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_checkin_id ON payment_transactions(checkin_id);
CREATE INDEX IF NOT EXISTS idx_patient_checkins_payment_status ON patient_check_ins(payment_status);
CREATE INDEX IF NOT EXISTS idx_patient_checkins_balance_due ON patient_check_ins(balance_due);

-- Create view for appointments with payment details
CREATE OR REPLACE VIEW appointment_payment_details AS
SELECT 
    pc.id as checkin_id,
    pc.patient_id,
    mp.first_name || ' ' || mp.last_name as patient_name,
    pc.date_in as appointment_date,
    pc.time_in,
    pc.location,
    pc.reason as service,
    pc.sub_reason as sub_service,
    pc.ack_by as practitioner,
    pc.total_service_cost,
    pc.copay_amount,
    pc.deductible_amount,
    pc.insurance_payment,
    pc.payment_amount as patient_payment,
    pc.balance_due,
    pc.payment_status,
    pc.payment_method,
    pc.payment_date,
    pc.payment_reference,
    pc.payment_notes
FROM patient_check_ins pc
JOIN master_patients mp ON pc.patient_id = mp.id
ORDER BY pc.date_in DESC, pc.time_in DESC;

-- Create RLS policies
ALTER TABLE payment_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Staff can view all payment transactions" ON payment_transactions
    FOR SELECT TO authenticated
    USING (true);

CREATE POLICY "Staff can create payment transactions" ON payment_transactions
    FOR INSERT TO authenticated
    WITH CHECK (true);

CREATE POLICY "Staff can update payment transactions" ON payment_transactions
    FOR UPDATE TO authenticated
    USING (true);

-- Function to calculate and update patient balance
CREATE OR REPLACE FUNCTION update_patient_balance()
RETURNS TRIGGER AS $$
BEGIN
    -- Update the master_patients table with current balance
    UPDATE master_patients
    SET current_balance = (
        SELECT COALESCE(SUM(balance_due), 0)
        FROM patient_check_ins
        WHERE patient_id = NEW.patient_id
        AND balance_due > 0
    )
    WHERE id = NEW.patient_id;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to update patient balance when check-in payment info changes
DROP TRIGGER IF EXISTS update_balance_on_checkin_payment ON patient_check_ins;
CREATE TRIGGER update_balance_on_checkin_payment
    AFTER INSERT OR UPDATE OF balance_due, payment_amount ON patient_check_ins
    FOR EACH ROW
    EXECUTE FUNCTION update_patient_balance();

-- Create trigger to update patient balance when payment transaction is added
DROP TRIGGER IF EXISTS update_balance_on_payment ON payment_transactions;
CREATE TRIGGER update_balance_on_payment
    AFTER INSERT ON payment_transactions
    FOR EACH ROW
    EXECUTE FUNCTION update_patient_balance();

-- Add payment method options enum (for reference)
COMMENT ON COLUMN patient_check_ins.payment_method IS 'Options: Cash, Card, Check, Care Credit, HSA, FSA, Gift Card, Insurance, Other';
COMMENT ON COLUMN patient_check_ins.payment_status IS 'Options: paid, partial, unpaid, pending_insurance, insurance_denied';