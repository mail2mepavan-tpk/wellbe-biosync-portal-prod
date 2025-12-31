-- Create email verification table
CREATE TABLE IF NOT EXISTS biosync_email_verifications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    email TEXT NOT NULL,
    submission_id TEXT NOT NULL,
    verification_token TEXT UNIQUE NOT NULL,
    verified BOOLEAN DEFAULT false,
    verified_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    
    -- Index for faster lookups
    INDEX idx_verification_token (verification_token),
    INDEX idx_email (email),
    INDEX idx_submission_id (submission_id)
);

-- Create gift cards table
CREATE TABLE IF NOT EXISTS biosync_gift_cards (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    code TEXT UNIQUE NOT NULL,
    email TEXT NOT NULL,
    amount DECIMAL(10,2) DEFAULT 25.00,
    submission_id TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    used BOOLEAN DEFAULT false,
    used_at TIMESTAMP,
    used_by TEXT,
    
    -- Index for faster lookups
    INDEX idx_gift_code (code),
    INDEX idx_email (email)
);

-- Enable RLS
ALTER TABLE biosync_email_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE biosync_gift_cards ENABLE ROW LEVEL SECURITY;

-- Create policies for anonymous access (public verification)
CREATE POLICY "Anyone can read email verifications" 
    ON biosync_email_verifications 
    FOR SELECT 
    USING (true);

CREATE POLICY "Service role can insert email verifications" 
    ON biosync_email_verifications 
    FOR INSERT 
    WITH CHECK (true);

CREATE POLICY "Service role can update email verifications" 
    ON biosync_email_verifications 
    FOR UPDATE 
    USING (true);

-- Gift card policies
CREATE POLICY "Anyone can read gift cards by code" 
    ON biosync_gift_cards 
    FOR SELECT 
    USING (true);

CREATE POLICY "Service role can manage gift cards" 
    ON biosync_gift_cards 
    FOR ALL 
    USING (true);

-- Create function to clean up old unverified emails (optional)
CREATE OR REPLACE FUNCTION cleanup_old_verifications()
RETURNS void AS $$
BEGIN
    DELETE FROM biosync_email_verifications
    WHERE verified = false 
    AND created_at < NOW() - INTERVAL '7 days';
END;
$$ LANGUAGE plpgsql;

-- Create a scheduled job to run cleanup (if using pg_cron extension)
-- SELECT cron.schedule('cleanup-old-verifications', '0 0 * * *', 'SELECT cleanup_old_verifications();');