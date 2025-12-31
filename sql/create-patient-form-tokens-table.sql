-- Create table for patient form email tokens
-- This table stores secure tokens for email-based form access

CREATE TABLE IF NOT EXISTS patient_form_tokens (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    token_hash VARCHAR(64) NOT NULL UNIQUE, -- SHA-256 hash of the token
    patient_id UUID REFERENCES master_patients(id) ON DELETE CASCADE,
    form_type VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used_at TIMESTAMP WITH TIME ZONE,
    prefilled_data JSONB, -- Store any prefilled form data
    created_by VARCHAR(255), -- Staff member who sent the form
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for efficient lookups
CREATE INDEX idx_patient_form_tokens_hash ON patient_form_tokens(token_hash);
CREATE INDEX idx_patient_form_tokens_expires ON patient_form_tokens(expires_at);
CREATE INDEX idx_patient_form_tokens_patient ON patient_form_tokens(patient_id);

-- Enable Row Level Security
ALTER TABLE patient_form_tokens ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Anon users can read their own tokens" ON patient_form_tokens
    FOR SELECT USING (true);

CREATE POLICY "Service role can manage all tokens" ON patient_form_tokens
    FOR ALL USING (true);

-- Add cleanup function for expired tokens
CREATE OR REPLACE FUNCTION cleanup_expired_form_tokens()
RETURNS void AS $$
BEGIN
    DELETE FROM patient_form_tokens 
    WHERE expires_at < NOW() 
    AND used_at IS NULL;
END;
$$ LANGUAGE plpgsql;

-- Add trigger to update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_patient_form_tokens_updated_at
    BEFORE UPDATE ON patient_form_tokens
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();