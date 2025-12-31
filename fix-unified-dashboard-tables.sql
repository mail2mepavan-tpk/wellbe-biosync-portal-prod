-- Fix Unified Dashboard Tables
-- Run this SQL in Supabase SQL Editor

-- 1. Add balance_due to appointments table
DO $$ 
BEGIN
    -- Check if appointments table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'appointments') THEN
        -- Add balance_due column if it doesn't exist
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_name = 'appointments' AND column_name = 'balance_due'
        ) THEN
            ALTER TABLE appointments ADD COLUMN balance_due DECIMAL(10,2) DEFAULT 0;
            RAISE NOTICE 'Added balance_due column to appointments table';
        ELSE
            RAISE NOTICE 'balance_due column already exists in appointments table';
        END IF;
        
        -- Create index for performance
        IF NOT EXISTS (
            SELECT 1 FROM pg_indexes 
            WHERE tablename = 'appointments' AND indexname = 'idx_appointments_balance_due'
        ) THEN
            CREATE INDEX idx_appointments_balance_due ON appointments(balance_due) WHERE balance_due > 0;
            RAISE NOTICE 'Created index on balance_due';
        END IF;
    ELSE
        RAISE WARNING 'appointments table does not exist!';
    END IF;
END $$;

-- 2. Create activity_logs table for the Activity Dashboard
CREATE TABLE IF NOT EXISTS activity_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID REFERENCES master_patients(id),
    patient_name VARCHAR(255),
    action VARCHAR(100) NOT NULL,
    details TEXT,
    created_by VARCHAR(255),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    location VARCHAR(100),
    meta JSONB DEFAULT '{}'
);

-- Create indexes for activity_logs
CREATE INDEX IF NOT EXISTS idx_activity_logs_patient ON activity_logs(patient_id);
CREATE INDEX IF NOT EXISTS idx_activity_logs_created ON activity_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_action ON activity_logs(action);

-- Grant permissions
GRANT ALL ON activity_logs TO anon;

-- 3. Insert some test activity data
INSERT INTO activity_logs (patient_name, action, details, created_by, location) 
VALUES 
    ('Test Patient', 'check_in', 'Patient checked in for appointment', 'Front Desk', 'Birmingham'),
    ('Test Patient 2', 'form_submitted', 'Submitted intake form', 'System', 'UWM')
ON CONFLICT DO NOTHING;

-- 4. Create a trigger to log patient check-ins automatically
CREATE OR REPLACE FUNCTION log_patient_checkin()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO activity_logs (
        patient_id,
        patient_name,
        action,
        details,
        created_by,
        location,
        meta
    ) VALUES (
        NEW.patient_id,
        NEW.patient_name,
        'check_in',
        CONCAT('Checked in for ', COALESCE(NEW.service, 'appointment')),
        COALESCE(NEW.created_by, 'System'),
        NEW.location,
        jsonb_build_object(
            'check_in_id', NEW.id,
            'service', NEW.service,
            'provider', NEW.provider
        )
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger on patient_check_ins if table exists
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'patient_check_ins') THEN
        DROP TRIGGER IF EXISTS log_checkin_activity ON patient_check_ins;
        CREATE TRIGGER log_checkin_activity
            AFTER INSERT ON patient_check_ins
            FOR EACH ROW
            EXECUTE FUNCTION log_patient_checkin();
        RAISE NOTICE 'Created trigger for logging check-ins';
    END IF;
END $$;

-- 5. Create a view for recent activities
CREATE OR REPLACE VIEW recent_activities AS
SELECT 
    a.*,
    p.first_name,
    p.last_name,
    p.email,
    p.phone
FROM activity_logs a
LEFT JOIN master_patients p ON a.patient_id = p.id
WHERE a.created_at >= CURRENT_DATE - INTERVAL '7 days'
ORDER BY a.created_at DESC;

-- Grant permissions on view
GRANT SELECT ON recent_activities TO anon;

-- 6. Verify all tables are ready
SELECT 
    'appointments' as table_name,
    EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'appointments') as exists,
    EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'appointments' AND column_name = 'balance_due') as has_balance_due
UNION ALL
SELECT 
    'patient_check_ins',
    EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'patient_check_ins'),
    EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'patient_check_ins' AND column_name = 'balance_due')
UNION ALL
SELECT 
    'activity_logs',
    EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'activity_logs'),
    true
UNION ALL
SELECT 
    'billing_inquiries',
    EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'billing_inquiries'),
    true
UNION ALL
SELECT 
    'warm_leads',
    EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'warm_leads'),
    true;