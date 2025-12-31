-- Create table for storing pre-filled form tokens
CREATE TABLE IF NOT EXISTS tt_prefilled_tokens (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    token_hash TEXT NOT NULL UNIQUE,
    patient_id UUID NOT NULL REFERENCES master_patients(id) ON DELETE CASCADE,
    form_type TEXT DEFAULT 'tt', -- 'tt' or 'biosync'
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used BOOLEAN DEFAULT FALSE,
    used_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by TEXT NOT NULL
);

-- Create index for token lookups
CREATE INDEX idx_tt_prefilled_tokens_hash ON tt_prefilled_tokens(token_hash);
CREATE INDEX idx_tt_prefilled_tokens_patient ON tt_prefilled_tokens(patient_id);
CREATE INDEX idx_tt_prefilled_tokens_expires ON tt_prefilled_tokens(expires_at);

-- Enable RLS
ALTER TABLE tt_prefilled_tokens ENABLE ROW LEVEL SECURITY;

-- Policy for staff to create tokens
CREATE POLICY "Staff can create prefilled tokens" ON tt_prefilled_tokens
    FOR INSERT
    WITH CHECK (true);

-- Policy for anyone with valid token to read
CREATE POLICY "Anyone can read valid tokens" ON tt_prefilled_tokens
    FOR SELECT
    USING (expires_at > NOW() AND used = FALSE);

-- Policy for system to update used status
CREATE POLICY "System can update token usage" ON tt_prefilled_tokens
    FOR UPDATE
    USING (true)
    WITH CHECK (true);

-- Function to clean up expired tokens
CREATE OR REPLACE FUNCTION cleanup_expired_prefilled_tokens()
RETURNS void AS $$
BEGIN
    DELETE FROM tt_prefilled_tokens
    WHERE expires_at < NOW() - INTERVAL '7 days';
END;
$$ LANGUAGE plpgsql;

-- Add form_type column to existing table if it doesn't exist
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'tt_prefilled_tokens' AND column_name = 'form_type'
    ) THEN
        ALTER TABLE tt_prefilled_tokens ADD COLUMN form_type TEXT DEFAULT 'tt';
    END IF;
END $$;