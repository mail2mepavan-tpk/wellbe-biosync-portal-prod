-- Supabase migration: Add Salesforce sync fields to patient_checkins
-- Run this in Supabase SQL editor

-- Add Salesforce sync fields
ALTER TABLE patient_checkins 
ADD COLUMN IF NOT EXISTS salesforce_contact_id TEXT,
ADD COLUMN IF NOT EXISTS salesforce_checkin_id TEXT,
ADD COLUMN IF NOT EXISTS sf_sync_status TEXT DEFAULT 'pending' CHECK (sf_sync_status IN ('pending', 'processing', 'success', 'failed', 'needs_disambiguation')),
ADD COLUMN IF NOT EXISTS sf_sync_attempts INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS sf_last_sync_error TEXT,
ADD COLUMN IF NOT EXISTS sf_last_sync_attempt TIMESTAMP WITH TIME ZONE;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_patient_checkins_sf_sync_status ON patient_checkins(sf_sync_status);
CREATE INDEX IF NOT EXISTS idx_patient_checkins_salesforce_contact_id ON patient_checkins(salesforce_contact_id);
CREATE INDEX IF NOT EXISTS idx_patient_checkins_phone ON patient_checkins(phone);

-- Create sync queue table for retry management
CREATE TABLE IF NOT EXISTS salesforce_sync_queue (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    checkin_id UUID REFERENCES patient_checkins(id) ON DELETE CASCADE,
    priority INTEGER DEFAULT 5,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    next_retry_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 5,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'cancelled'))
);

-- Create index for queue processing
CREATE INDEX IF NOT EXISTS idx_sync_queue_next_retry ON salesforce_sync_queue(next_retry_at, status);

-- Function to automatically queue new check-ins
CREATE OR REPLACE FUNCTION queue_salesforce_sync()
RETURNS TRIGGER AS $$
BEGIN
    -- Only queue if not already synced
    IF NEW.sf_sync_status = 'pending' THEN
        INSERT INTO salesforce_sync_queue (checkin_id)
        VALUES (NEW.id);
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to queue syncs on new check-ins
DROP TRIGGER IF EXISTS trigger_queue_salesforce_sync ON patient_checkins;
CREATE TRIGGER trigger_queue_salesforce_sync
    AFTER INSERT ON patient_checkins
    FOR EACH ROW
    EXECUTE FUNCTION queue_salesforce_sync();

-- View for monitoring sync status
CREATE OR REPLACE VIEW salesforce_sync_status AS
SELECT 
    DATE(created_at) as check_in_date,
    location,
    COUNT(*) as total_checkins,
    COUNT(CASE WHEN sf_sync_status = 'success' THEN 1 END) as synced,
    COUNT(CASE WHEN sf_sync_status = 'pending' THEN 1 END) as pending,
    COUNT(CASE WHEN sf_sync_status = 'failed' THEN 1 END) as failed,
    COUNT(CASE WHEN sf_sync_status = 'needs_disambiguation' THEN 1 END) as needs_review
FROM patient_checkins
WHERE created_at >= CURRENT_DATE - INTERVAL '7 days'
GROUP BY DATE(created_at), location
ORDER BY check_in_date DESC, location;

-- Function to retry failed syncs with exponential backoff
CREATE OR REPLACE FUNCTION calculate_next_retry(retry_count INTEGER)
RETURNS TIMESTAMP WITH TIME ZONE AS $$
BEGIN
    -- Exponential backoff: 1 min, 5 min, 15 min, 1 hour, 6 hours
    CASE retry_count
        WHEN 0 THEN RETURN NOW() + INTERVAL '1 minute';
        WHEN 1 THEN RETURN NOW() + INTERVAL '5 minutes';
        WHEN 2 THEN RETURN NOW() + INTERVAL '15 minutes';
        WHEN 3 THEN RETURN NOW() + INTERVAL '1 hour';
        WHEN 4 THEN RETURN NOW() + INTERVAL '6 hours';
        ELSE RETURN NOW() + INTERVAL '24 hours';
    END CASE;
END;
$$ LANGUAGE plpgsql;