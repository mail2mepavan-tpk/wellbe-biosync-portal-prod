-- Add missing columns to patient_email_history table
-- These columns are being used by the email-peptide-instructions function

-- Add patient_name column if it doesn't exist
ALTER TABLE patient_email_history 
ADD COLUMN IF NOT EXISTS patient_name TEXT;

-- Add template_type column if it doesn't exist
ALTER TABLE patient_email_history 
ADD COLUMN IF NOT EXISTS template_type TEXT;

-- Add metadata column if it doesn't exist
ALTER TABLE patient_email_history 
ADD COLUMN IF NOT EXISTS metadata JSONB;

-- Add email_content column if it doesn't exist
ALTER TABLE patient_email_history 
ADD COLUMN IF NOT EXISTS email_content TEXT;

-- Add email_subject column if it doesn't exist
ALTER TABLE patient_email_history 
ADD COLUMN IF NOT EXISTS email_subject TEXT;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_patient_email_history_patient_name 
ON patient_email_history(patient_name);

CREATE INDEX IF NOT EXISTS idx_patient_email_history_template_type 
ON patient_email_history(template_type);

-- Add a comment to document the purpose
COMMENT ON COLUMN patient_email_history.metadata IS 'Additional metadata for the email (e.g., peptide details, dosing information)';
COMMENT ON COLUMN patient_email_history.template_type IS 'Type of email template used (e.g., peptide_instructions, welcome, appointment_reminder)';