-- Add is_active column to biosync_uploaded_files table
-- This column is used for soft deletes

-- Add the column if it doesn't exist
ALTER TABLE biosync_uploaded_files 
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true;

-- Update any existing rows to be active
UPDATE biosync_uploaded_files 
SET is_active = true 
WHERE is_active IS NULL;

-- Add an index for better query performance
CREATE INDEX IF NOT EXISTS idx_biosync_uploaded_files_active 
ON biosync_uploaded_files(is_active);

-- Verify the column was added
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_name = 'biosync_uploaded_files'
AND column_name = 'is_active';