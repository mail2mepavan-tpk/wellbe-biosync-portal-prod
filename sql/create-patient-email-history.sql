-- Create patient email history table to track all emails sent to patients
-- Created: August 30, 2025

-- Create the email history table
CREATE TABLE IF NOT EXISTS patient_email_history (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID REFERENCES master_patients(id) ON DELETE CASCADE,
    patient_email TEXT NOT NULL,
    campaign_id UUID REFERENCES email_campaigns(id) ON DELETE SET NULL,
    campaign_name TEXT,
    email_subject TEXT,
    email_content TEXT,
    sent_at TIMESTAMPTZ DEFAULT NOW(),
    sent_by TEXT,
    template_used TEXT,
    status TEXT DEFAULT 'sent', -- sent, failed, bounced, opened, clicked
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_patient_email_history_patient_id ON patient_email_history(patient_id);
CREATE INDEX idx_patient_email_history_patient_email ON patient_email_history(patient_email);
CREATE INDEX idx_patient_email_history_sent_at ON patient_email_history(sent_at DESC);
CREATE INDEX idx_patient_email_history_campaign_id ON patient_email_history(campaign_id);

-- Add comments
COMMENT ON TABLE patient_email_history IS 'Tracks all marketing emails sent to each patient';
COMMENT ON COLUMN patient_email_history.patient_id IS 'Reference to master_patients table (may be null for emails not in database)';
COMMENT ON COLUMN patient_email_history.patient_email IS 'Email address the message was sent to';
COMMENT ON COLUMN patient_email_history.campaign_id IS 'Reference to the email campaign';
COMMENT ON COLUMN patient_email_history.campaign_name IS 'Name of the campaign for easy reference';
COMMENT ON COLUMN patient_email_history.email_subject IS 'Subject line of the email (with variables replaced)';
COMMENT ON COLUMN patient_email_history.email_content IS 'Full content of the email (with variables replaced)';
COMMENT ON COLUMN patient_email_history.sent_by IS 'Email address of staff member who sent it';
COMMENT ON COLUMN patient_email_history.template_used IS 'Name of template if one was used';
COMMENT ON COLUMN patient_email_history.status IS 'Delivery status of the email';

-- Create a view for easy querying with patient info
CREATE OR REPLACE VIEW patient_email_history_view AS
SELECT 
    peh.*,
    mp.first_name,
    mp.last_name,
    mp.phone,
    mp.preferred_location,
    ec.status as campaign_status,
    ec.sent_count as campaign_total_sent
FROM patient_email_history peh
LEFT JOIN master_patients mp ON peh.patient_id = mp.id
LEFT JOIN email_campaigns ec ON peh.campaign_id = ec.id
ORDER BY peh.sent_at DESC;

-- Grant permissions (adjust based on your needs)
GRANT SELECT ON patient_email_history TO authenticated;
GRANT ALL ON patient_email_history TO service_role;
GRANT SELECT ON patient_email_history_view TO authenticated;

-- Verify the table was created
SELECT 
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'patient_email_history'
ORDER BY ordinal_position;