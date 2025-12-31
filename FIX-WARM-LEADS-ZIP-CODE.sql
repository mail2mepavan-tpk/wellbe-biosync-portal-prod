-- URGENT FIX: Add zip_code column to warm_leads table
-- Run this in Supabase SQL Editor immediately

-- 1. Add the zip_code column
ALTER TABLE warm_leads
ADD COLUMN IF NOT EXISTS zip_code VARCHAR(10);

-- 2. Add comment to document the column
COMMENT ON COLUMN warm_leads.zip_code IS 'ZIP/Postal code for the lead address';

-- 3. Grant necessary permissions
GRANT ALL ON warm_leads TO authenticated;
GRANT ALL ON warm_leads TO anon;

-- 4. Verify the column was added
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'warm_leads' 
AND column_name = 'zip_code';

-- You should see:
-- column_name | data_type
-- zip_code    | character varying