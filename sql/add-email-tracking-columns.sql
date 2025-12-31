-- Add email tracking columns to master_patients table
-- This tracks email campaign history for each patient

-- Add columns if they don't exist
ALTER TABLE master_patients 
ADD COLUMN IF NOT EXISTS last_email_sent TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS total_emails_sent INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS email_opt_out BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS email_opt_out_date TIMESTAMP WITH TIME ZONE;

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_master_patients_email_tracking 
ON master_patients (last_email_sent, email_opt_out);

-- Grant permissions
GRANT UPDATE (last_email_sent, total_emails_sent, email_opt_out, email_opt_out_date) ON master_patients TO anon;

-- Add comment for documentation
COMMENT ON COLUMN master_patients.last_email_sent IS 'Timestamp of the last marketing email sent to this patient';
COMMENT ON COLUMN master_patients.total_emails_sent IS 'Total count of marketing emails sent to this patient';
COMMENT ON COLUMN master_patients.email_opt_out IS 'Whether the patient has opted out of marketing emails';
COMMENT ON COLUMN master_patients.email_opt_out_date IS 'When the patient opted out of marketing emails';