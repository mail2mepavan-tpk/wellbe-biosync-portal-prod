-- Add assigned_to column to billing_inquiries table
-- This allows staff to assign billing inquiries to specific people for follow-up

-- Add the assigned_to column if it doesn't exist
ALTER TABLE billing_inquiries 
ADD COLUMN IF NOT EXISTS assigned_to VARCHAR(255);

-- Add when the assignment was made
ALTER TABLE billing_inquiries 
ADD COLUMN IF NOT EXISTS assigned_at TIMESTAMP WITH TIME ZONE;

-- Add who made the assignment
ALTER TABLE billing_inquiries 
ADD COLUMN IF NOT EXISTS assigned_by VARCHAR(255);

-- Create index for better performance when filtering by assigned person
CREATE INDEX IF NOT EXISTS idx_billing_inquiries_assigned_to 
ON billing_inquiries(assigned_to);

-- Grant permissions to ensure all users can update assignments
GRANT ALL ON billing_inquiries TO authenticated;
GRANT ALL ON billing_inquiries TO anon;