-- Add payment tracking fields to appointments table
-- These fields are needed for the payment hold/approval system

-- Add amount_paid field if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'appointments' 
        AND column_name = 'amount_paid'
    ) THEN
        ALTER TABLE appointments ADD COLUMN amount_paid INTEGER DEFAULT 0;
        COMMENT ON COLUMN appointments.amount_paid IS 'Amount paid in cents';
    END IF;
END $$;

-- Add balance_due field if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'appointments' 
        AND column_name = 'balance_due'
    ) THEN
        ALTER TABLE appointments ADD COLUMN balance_due INTEGER DEFAULT 0;
        COMMENT ON COLUMN appointments.balance_due IS 'Remaining balance in cents';
    END IF;
END $$;

-- Add approved_at field if it doesn't exist (for approval tracking)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'appointments' 
        AND column_name = 'approved_at'
    ) THEN
        ALTER TABLE appointments ADD COLUMN approved_at TIMESTAMP WITH TIME ZONE;
        COMMENT ON COLUMN appointments.approved_at IS 'Timestamp when appointment was approved';
    END IF;
END $$;

-- Add approved_by field if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'appointments' 
        AND column_name = 'approved_by'
    ) THEN
        ALTER TABLE appointments ADD COLUMN approved_by UUID;
        COMMENT ON COLUMN appointments.approved_by IS 'ID of user who approved the appointment';
    END IF;
END $$;

-- Add approval_notes field if it doesn't exist
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'appointments' 
        AND column_name = 'approval_notes'
    ) THEN
        ALTER TABLE appointments ADD COLUMN approval_notes TEXT;
        COMMENT ON COLUMN appointments.approval_notes IS 'Notes from approval process';
    END IF;
END $$;

-- Verify the columns were added
SELECT column_name, data_type, is_nullable, column_default 
FROM information_schema.columns 
WHERE table_name = 'appointments' 
AND column_name IN ('amount_paid', 'balance_due', 'approved_at', 'approved_by', 'approval_notes')
ORDER BY column_name;