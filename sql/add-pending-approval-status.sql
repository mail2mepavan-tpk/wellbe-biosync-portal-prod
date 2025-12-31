-- Add 'pending_approval' to the appointment_status enum
-- This allows appointments to be held for staff approval before payment capture

-- First, check if the value already exists to avoid errors
DO $$ 
BEGIN
    -- Check if 'pending_approval' already exists in the enum
    IF NOT EXISTS (
        SELECT 1 
        FROM pg_enum 
        WHERE enumlabel = 'pending_approval' 
        AND enumtypid = (
            SELECT oid 
            FROM pg_type 
            WHERE typname = 'appointment_status'
        )
    ) THEN
        -- Add the new enum value
        ALTER TYPE appointment_status ADD VALUE 'pending_approval' AFTER 'pending_payment';
    END IF;
END $$;

-- Verify the enum values
SELECT unnest(enum_range(NULL::appointment_status)) as appointment_status_values;

-- Update any appointments currently marked as 'pending_payment' that have payment_intent_id
-- These are likely the ones waiting for approval
UPDATE appointments 
SET status = 'pending_approval' 
WHERE status = 'pending_payment' 
AND payment_intent_id IS NOT NULL
AND channel = 'online'
AND created_at >= CURRENT_DATE - INTERVAL '7 days'; -- Only update recent appointments

-- Create an index for faster queries on the approval queue
CREATE INDEX IF NOT EXISTS idx_appointments_pending_approval 
ON appointments(status, created_at) 
WHERE status = 'pending_approval';