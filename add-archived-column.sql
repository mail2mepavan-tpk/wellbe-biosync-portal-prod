-- ADD ARCHIVED COLUMN TO STAFF TABLE
-- Run this in Supabase SQL Editor to add the missing archived column

-- Add the archived column if it doesn't exist
ALTER TABLE staff 
ADD COLUMN IF NOT EXISTS archived BOOLEAN DEFAULT false;

-- Update any existing records to not be archived by default
UPDATE staff 
SET archived = false 
WHERE archived IS NULL;

-- Show updated staff table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'staff' 
ORDER BY ordinal_position;

-- Success message
SELECT 'Archived column added to staff table!' as message;