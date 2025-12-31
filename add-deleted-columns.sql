-- Add missing columns for soft delete functionality
ALTER TABLE patient_checkins 
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ DEFAULT NULL;

-- Note: deleted_by column is optional, removing from sync code instead