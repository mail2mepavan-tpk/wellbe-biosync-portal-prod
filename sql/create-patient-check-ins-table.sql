-- Create patient_check_ins table if it doesn't exist
-- This table tracks patient check-ins and payment information

CREATE TABLE IF NOT EXISTS patient_check_ins (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID NOT NULL,
    appointment_id UUID,
    date_in DATE NOT NULL DEFAULT CURRENT_DATE,
    time_in TIME NOT NULL DEFAULT CURRENT_TIME,
    time_out TIME,
    location VARCHAR(100),
    reason VARCHAR(255),
    sub_reason VARCHAR(255),
    ack_by VARCHAR(100),
    status VARCHAR(50) DEFAULT 'checked_in',
    
    -- Payment tracking columns
    payment_status VARCHAR(50) DEFAULT 'unpaid',
    payment_amount DECIMAL(10,2) DEFAULT 0,
    payment_method VARCHAR(50),
    payment_date TIMESTAMP,
    payment_reference VARCHAR(255),
    balance_due DECIMAL(10,2) DEFAULT 0,
    insurance_payment DECIMAL(10,2) DEFAULT 0,
    insurance_payment_date TIMESTAMP,
    insurance_reference VARCHAR(255),
    copay_amount DECIMAL(10,2) DEFAULT 0,
    deductible_amount DECIMAL(10,2) DEFAULT 0,
    total_service_cost DECIMAL(10,2) DEFAULT 0,
    payment_notes TEXT,
    payment_recorded_by VARCHAR(100),
    payment_recorded_at TIMESTAMP,
    
    -- Timestamps
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_patient_check_ins_patient_id ON patient_check_ins(patient_id);
CREATE INDEX IF NOT EXISTS idx_patient_check_ins_appointment_id ON patient_check_ins(appointment_id);
CREATE INDEX IF NOT EXISTS idx_patient_check_ins_date_in ON patient_check_ins(date_in);
CREATE INDEX IF NOT EXISTS idx_patient_check_ins_location ON patient_check_ins(location);
CREATE INDEX IF NOT EXISTS idx_patient_check_ins_payment_status ON patient_check_ins(payment_status);
CREATE INDEX IF NOT EXISTS idx_patient_check_ins_balance_due ON patient_check_ins(balance_due);

-- Enable Row Level Security
ALTER TABLE patient_check_ins ENABLE ROW LEVEL SECURITY;

-- Create policy for anonymous read access (for testing)
CREATE POLICY "Allow anonymous read access to patient_check_ins" 
ON patient_check_ins FOR SELECT 
USING (true);

-- Create policy for authenticated users to manage check-ins
CREATE POLICY "Allow authenticated users to manage patient_check_ins" 
ON patient_check_ins FOR ALL 
USING (true);

-- Add foreign key constraint to appointments table if it exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'appointments') THEN
        ALTER TABLE patient_check_ins 
        ADD CONSTRAINT fk_patient_check_ins_appointment 
        FOREIGN KEY (appointment_id) 
        REFERENCES appointments(id) 
        ON DELETE SET NULL;
    END IF;
END $$;

-- Add comment to document the table
COMMENT ON TABLE patient_check_ins IS 'Tracks patient check-ins and payment information for appointments';
COMMENT ON COLUMN patient_check_ins.payment_method IS 'Payment method: Cash, Card, Check, Care Credit, HSA, FSA, Gift Card, Insurance, Other';
COMMENT ON COLUMN patient_check_ins.payment_status IS 'Payment status: paid, partial, unpaid, pending_insurance, insurance_denied';