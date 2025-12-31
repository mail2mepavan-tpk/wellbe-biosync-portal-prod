-- Add security columns to wallet_accounts table for PIN retry tracking
-- Date: December 8, 2025

-- Add PIN retry count column if it doesn't exist
ALTER TABLE wallet_accounts 
ADD COLUMN IF NOT EXISTS pin_retry_count INTEGER DEFAULT 0;

-- Add locked_until column for temporary lockouts
ALTER TABLE wallet_accounts 
ADD COLUMN IF NOT EXISTS locked_until TIMESTAMPTZ;

-- Add last_auth_at column to track last successful authentication
ALTER TABLE wallet_accounts 
ADD COLUMN IF NOT EXISTS last_auth_at TIMESTAMPTZ;

-- Add index on locked_until for finding locked wallets
CREATE INDEX IF NOT EXISTS idx_wallet_accounts_locked_until 
ON wallet_accounts(locked_until) 
WHERE locked_until IS NOT NULL;

-- Add check constraint to ensure pin_retry_count is non-negative
ALTER TABLE wallet_accounts 
ADD CONSTRAINT chk_pin_retry_count_non_negative 
CHECK (pin_retry_count >= 0);

-- Create wallet_auth_attempts table for logging
CREATE TABLE IF NOT EXISTS wallet_auth_attempts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    wallet_number VARCHAR(32),
    wallet_id UUID REFERENCES wallet_accounts(id),
    ip_address TEXT,
    user_agent TEXT,
    success BOOLEAN NOT NULL,
    failure_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add indexes for wallet_auth_attempts
CREATE INDEX IF NOT EXISTS idx_wallet_auth_attempts_wallet_number 
ON wallet_auth_attempts(wallet_number);

CREATE INDEX IF NOT EXISTS idx_wallet_auth_attempts_wallet_id 
ON wallet_auth_attempts(wallet_id);

CREATE INDEX IF NOT EXISTS idx_wallet_auth_attempts_created_at 
ON wallet_auth_attempts(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_wallet_auth_attempts_success 
ON wallet_auth_attempts(success);

-- Enable RLS on wallet_auth_attempts
ALTER TABLE wallet_auth_attempts ENABLE ROW LEVEL SECURITY;

-- Allow service_role full access to wallet_auth_attempts
CREATE POLICY "Allow service_role full access to wallet_auth_attempts" 
ON wallet_auth_attempts FOR ALL 
USING (auth.role() = 'service_role');

-- Add comments for documentation
COMMENT ON COLUMN wallet_accounts.pin_retry_count IS 'Number of consecutive failed PIN attempts';
COMMENT ON COLUMN wallet_accounts.locked_until IS 'Timestamp until which the wallet is locked due to failed PIN attempts';
COMMENT ON COLUMN wallet_accounts.last_auth_at IS 'Last successful authentication timestamp';
COMMENT ON TABLE wallet_auth_attempts IS 'Audit log of all wallet authentication attempts for security tracking';