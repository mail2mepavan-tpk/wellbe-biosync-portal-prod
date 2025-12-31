-- Add process_notes column to billing_inquiries table
-- This allows staff to add notes at any status, not just when completed

-- First, add the new column
ALTER TABLE billing_inquiries 
ADD COLUMN IF NOT EXISTS process_notes TEXT;

-- Add who updated the process notes
ALTER TABLE billing_inquiries 
ADD COLUMN IF NOT EXISTS process_notes_updated_by VARCHAR(255);

-- Add when process notes were last updated
ALTER TABLE billing_inquiries 
ADD COLUMN IF NOT EXISTS process_notes_updated_at TIMESTAMP WITH TIME ZONE;

-- Update the check constraint to include new statuses if needed
ALTER TABLE billing_inquiries 
DROP CONSTRAINT IF EXISTS billing_inquiries_status_check;

ALTER TABLE billing_inquiries 
ADD CONSTRAINT billing_inquiries_status_check 
CHECK (status IN ('incomplete', 'in_process', 'completed', 'open', 'resolved', 'pending'));

-- Migrate any existing 'open' status to 'incomplete' for consistency
UPDATE billing_inquiries 
SET status = 'incomplete' 
WHERE status = 'open';

-- Migrate any existing 'resolved' status to 'completed' for consistency
UPDATE billing_inquiries 
SET status = 'completed' 
WHERE status = 'resolved';

-- Create index on new columns for performance
CREATE INDEX IF NOT EXISTS idx_billing_inquiries_process_notes_updated_at 
ON billing_inquiries(process_notes_updated_at DESC);

-- Update the trigger function to handle process notes timestamp
CREATE OR REPLACE FUNCTION update_billing_inquiries_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    
    -- If process_notes changed, update the process notes timestamp
    IF OLD.process_notes IS DISTINCT FROM NEW.process_notes THEN
        NEW.process_notes_updated_at = CURRENT_TIMESTAMP;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Recreate the trigger
DROP TRIGGER IF EXISTS update_billing_inquiries_timestamp ON billing_inquiries;
CREATE TRIGGER update_billing_inquiries_timestamp
    BEFORE UPDATE ON billing_inquiries
    FOR EACH ROW
    EXECUTE FUNCTION update_billing_inquiries_updated_at();

-- Grant permissions on the table to ensure new columns are accessible
GRANT ALL ON billing_inquiries TO authenticated;
GRANT ALL ON billing_inquiries TO anon;