-- Fix patient_check_ins balance_due column issue
-- This ensures the balance_due column exists in the patient_check_ins table

-- 1. First check if patient_check_ins table exists and what columns it has
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'patient_check_ins'
    ) THEN
        RAISE NOTICE 'patient_check_ins table exists';
        
        -- Add balance_due column if it doesn't exist
        IF NOT EXISTS (
            SELECT 1 
            FROM information_schema.columns 
            WHERE table_schema = 'public' 
            AND table_name = 'patient_check_ins' 
            AND column_name = 'balance_due'
        ) THEN
            ALTER TABLE patient_check_ins 
            ADD COLUMN balance_due DECIMAL(10,2) DEFAULT 0;
            
            RAISE NOTICE 'Added balance_due column to patient_check_ins';
        ELSE
            RAISE NOTICE 'balance_due column already exists in patient_check_ins';
        END IF;
        
        -- Add other payment-related columns if they don't exist
        IF NOT EXISTS (
            SELECT 1 
            FROM information_schema.columns 
            WHERE table_schema = 'public' 
            AND table_name = 'patient_check_ins' 
            AND column_name = 'payment_status'
        ) THEN
            ALTER TABLE patient_check_ins 
            ADD COLUMN payment_status VARCHAR(50) DEFAULT 'unpaid';
            RAISE NOTICE 'Added payment_status column';
        END IF;
        
        IF NOT EXISTS (
            SELECT 1 
            FROM information_schema.columns 
            WHERE table_schema = 'public' 
            AND table_name = 'patient_check_ins' 
            AND column_name = 'payment_amount'
        ) THEN
            ALTER TABLE patient_check_ins 
            ADD COLUMN payment_amount DECIMAL(10,2) DEFAULT 0;
            RAISE NOTICE 'Added payment_amount column';
        END IF;
        
        IF NOT EXISTS (
            SELECT 1 
            FROM information_schema.columns 
            WHERE table_schema = 'public' 
            AND table_name = 'patient_check_ins' 
            AND column_name = 'total_service_cost'
        ) THEN
            ALTER TABLE patient_check_ins 
            ADD COLUMN total_service_cost DECIMAL(10,2) DEFAULT 0;
            RAISE NOTICE 'Added total_service_cost column';
        END IF;
        
    ELSE
        RAISE NOTICE 'patient_check_ins table does not exist - creating it';
        
        -- Create the table with all columns
        CREATE TABLE patient_check_ins (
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
        
        -- Create indexes
        CREATE INDEX idx_patient_check_ins_patient_id ON patient_check_ins(patient_id);
        CREATE INDEX idx_patient_check_ins_appointment_id ON patient_check_ins(appointment_id);
        CREATE INDEX idx_patient_check_ins_date_in ON patient_check_ins(date_in);
        CREATE INDEX idx_patient_check_ins_location ON patient_check_ins(location);
        CREATE INDEX idx_patient_check_ins_payment_status ON patient_check_ins(payment_status);
        CREATE INDEX idx_patient_check_ins_balance_due ON patient_check_ins(balance_due);
        
        -- Enable RLS
        ALTER TABLE patient_check_ins ENABLE ROW LEVEL SECURITY;
        
        -- Create policies
        CREATE POLICY "Allow all access to patient_check_ins" 
        ON patient_check_ins FOR ALL 
        USING (true);
        
        RAISE NOTICE 'Created patient_check_ins table with all columns';
    END IF;
END $$;

-- 2. Also check patient_checkins (no underscore) table
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'patient_checkins'
    ) THEN
        RAISE NOTICE 'patient_checkins table exists';
        
        -- Add balance_due column if it doesn't exist
        IF NOT EXISTS (
            SELECT 1 
            FROM information_schema.columns 
            WHERE table_schema = 'public' 
            AND table_name = 'patient_checkins' 
            AND column_name = 'balance_due'
        ) THEN
            ALTER TABLE patient_checkins 
            ADD COLUMN balance_due DECIMAL(10,2) DEFAULT 0;
            
            RAISE NOTICE 'Added balance_due column to patient_checkins';
        END IF;
    END IF;
END $$;

-- 3. Ensure appointments table has balance_due column
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 
        FROM information_schema.tables 
        WHERE table_schema = 'public' 
        AND table_name = 'appointments'
    ) THEN
        IF NOT EXISTS (
            SELECT 1 
            FROM information_schema.columns 
            WHERE table_schema = 'public' 
            AND table_name = 'appointments' 
            AND column_name = 'balance_due'
        ) THEN
            ALTER TABLE appointments 
            ADD COLUMN balance_due DECIMAL(10,2) DEFAULT 0;
            
            RAISE NOTICE 'Added balance_due column to appointments';
        END IF;
    END IF;
END $$;

-- 4. Create or replace the view for appointment payment details
CREATE OR REPLACE VIEW appointment_payment_details AS
SELECT 
    pc.id as checkin_id,
    pc.patient_id,
    pc.appointment_id,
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
    pc.payment_notes,
    apt.balance_due as appointment_balance_due
FROM patient_check_ins pc
LEFT JOIN appointments apt ON pc.appointment_id = apt.id;

-- 5. Grant permissions
GRANT SELECT ON appointment_payment_details TO anon;
GRANT SELECT ON appointment_payment_details TO authenticated;

-- 6. Verify the columns exist
SELECT 
    'Column Check Results:' as info,
    table_name,
    column_name,
    data_type
FROM information_schema.columns
WHERE table_schema = 'public'
    AND column_name = 'balance_due'
    AND table_name IN ('patient_check_ins', 'patient_checkins', 'appointments')
ORDER BY table_name;

-- 7. Test queries
SELECT 
    'patient_check_ins balance test:' as test,
    COUNT(*) as total_records,
    COUNT(CASE WHEN balance_due > 0 THEN 1 END) as records_with_balance
FROM patient_check_ins
UNION ALL
SELECT 
    'appointments balance test:' as test,
    COUNT(*) as total_records,
    COUNT(CASE WHEN balance_due > 0 THEN 1 END) as records_with_balance
FROM appointments;