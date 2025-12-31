-- Total Transformation Follow-up Tokens Table
-- For secure single-use tokens in weekly follow-up forms

CREATE TABLE IF NOT EXISTS tt_followup_tokens (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID REFERENCES master_patients(id) ON DELETE CASCADE,
    token VARCHAR(255) UNIQUE NOT NULL,
    week_number INTEGER NOT NULL CHECK (week_number BETWEEN 1 AND 12),
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    used_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by VARCHAR(255) DEFAULT 'system'
);

-- Indexes for performance
CREATE INDEX idx_tt_followup_tokens_token ON tt_followup_tokens(token);
CREATE INDEX idx_tt_followup_tokens_patient ON tt_followup_tokens(patient_id);
CREATE INDEX idx_tt_followup_tokens_expires ON tt_followup_tokens(expires_at);

-- Row Level Security
ALTER TABLE tt_followup_tokens ENABLE ROW LEVEL SECURITY;

-- No policies defined = no client access
-- Service key (used by Netlify functions) bypasses RLS automatically
-- This is the most secure approach - tokens are completely inaccessible from client

-- Function to generate secure token
CREATE OR REPLACE FUNCTION generate_followup_token(
    p_patient_id UUID,
    p_week_number INTEGER,
    p_expiry_hours INTEGER DEFAULT 72
)
RETURNS TABLE(token VARCHAR, expires_at TIMESTAMP WITH TIME ZONE) AS $$
DECLARE
    v_token VARCHAR;
    v_expires_at TIMESTAMP WITH TIME ZONE;
BEGIN
    -- Generate random token
    v_token := encode(gen_random_bytes(32), 'hex');
    v_expires_at := NOW() + (p_expiry_hours || ' hours')::INTERVAL;
    
    -- Insert token
    INSERT INTO tt_followup_tokens (patient_id, token, week_number, expires_at, created_by)
    VALUES (p_patient_id, v_token, p_week_number, v_expires_at, current_user);
    
    RETURN QUERY SELECT v_token, v_expires_at;
END;
$$ LANGUAGE plpgsql;

-- Function to clean up expired tokens
CREATE OR REPLACE FUNCTION cleanup_expired_followup_tokens()
RETURNS INTEGER AS $$
DECLARE
    v_count INTEGER;
BEGIN
    DELETE FROM tt_followup_tokens
    WHERE expires_at < NOW() OR used_at IS NOT NULL;
    
    GET DIAGNOSTICS v_count = ROW_COUNT;
    RETURN v_count;
END;
$$ LANGUAGE plpgsql;

COMMENT ON TABLE tt_followup_tokens IS 'Secure single-use tokens for TT weekly follow-up forms';