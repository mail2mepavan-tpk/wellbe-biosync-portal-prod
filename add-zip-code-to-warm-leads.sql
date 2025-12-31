-- Add zip_code column to warm_leads table
ALTER TABLE warm_leads
ADD COLUMN IF NOT EXISTS zip_code VARCHAR(10);

-- Add comment to document the column
COMMENT ON COLUMN warm_leads.zip_code IS 'ZIP/Postal code for the lead address';