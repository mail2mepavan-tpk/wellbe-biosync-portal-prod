-- Fix Staff Table Name Column
-- Ensure the 'name' column exists (not 'full_name')
-- Created: October 14, 2025

-- Add the 'name' column if it doesn't exist
ALTER TABLE staff ADD COLUMN IF NOT EXISTS name TEXT;

-- If you have a 'full_name' column but need 'name', copy the data
DO $$
BEGIN
    -- Check if both columns exist
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'staff' AND column_name = 'full_name') AND
       EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'staff' AND column_name = 'name') THEN
        -- Copy data from full_name to name where name is null
        UPDATE staff SET name = full_name WHERE name IS NULL AND full_name IS NOT NULL;
    END IF;
END $$;

-- Set default values for name column
UPDATE staff SET name = COALESCE(name, username, 'Staff Member') WHERE name IS NULL;

-- Make name column not null (after ensuring all records have values)
-- ALTER TABLE staff ALTER COLUMN name SET NOT NULL;

-- Show current table structure
SELECT column_name, data_type, is_nullable, column_default 
FROM information_schema.columns 
WHERE table_name = 'staff' 
AND column_name IN ('name', 'full_name', 'username')
ORDER BY column_name;