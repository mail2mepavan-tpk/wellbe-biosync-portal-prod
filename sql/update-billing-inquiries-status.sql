-- Update billing_inquiries table to support new status values
-- Run this AFTER creating the billing_inquiries table

-- First, update any existing 'open' status to 'incomplete'
UPDATE billing_inquiries 
SET status = 'incomplete' 
WHERE status = 'open';

-- Drop the old check constraint if it exists
ALTER TABLE billing_inquiries 
DROP CONSTRAINT IF EXISTS billing_inquiries_status_check;

-- Add new check constraint with the new status values
ALTER TABLE billing_inquiries 
ADD CONSTRAINT billing_inquiries_status_check 
CHECK (status IN ('incomplete', 'in_process', 'completed'));

-- Update the default value
ALTER TABLE billing_inquiries 
ALTER COLUMN status SET DEFAULT 'incomplete';