-- Add soft delete capability to patient_checkins table
-- This allows us to mark records as deleted without removing them

-- Add deleted_at column if it doesn't exist
ALTER TABLE patient_checkins 
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMP WITH TIME ZONE;

-- Create index for faster queries on non-deleted records
CREATE INDEX IF NOT EXISTS idx_patient_checkins_deleted_at 
ON patient_checkins(deleted_at);

-- Update RLS policies to handle soft deletes
-- Allow anyone to soft delete (update deleted_at)
CREATE POLICY "Anyone can soft delete checkins" ON patient_checkins
    FOR UPDATE TO anon
    USING (deleted_at IS NULL)
    WITH CHECK (deleted_at IS NOT NULL);

-- Optional: Create a view for active (non-deleted) checkins
CREATE OR REPLACE VIEW active_patient_checkins AS
SELECT * FROM patient_checkins
WHERE deleted_at IS NULL;

-- Grant permissions on the view
GRANT SELECT ON active_patient_checkins TO anon;