-- Be Well Reserve™ Card System Migration
-- Adds wallet number (16-digit card number) and PIN functionality

-- Add new columns to wallet_accounts table
ALTER TABLE wallet_accounts
ADD COLUMN wallet_number VARCHAR(32) UNIQUE,
ADD COLUMN wallet_pin_hash TEXT,
ADD COLUMN wallet_status TEXT NOT NULL DEFAULT 'active' CHECK (wallet_status IN ('active', 'replaced', 'blocked')),
ADD COLUMN replaced_by_wallet_id UUID REFERENCES wallet_accounts(id),
ADD COLUMN last_pin_change_at TIMESTAMPTZ,
ADD COLUMN last_used_at TIMESTAMPTZ;

-- Add index for wallet number lookups
CREATE INDEX idx_wallet_accounts_wallet_number ON wallet_accounts(wallet_number) WHERE wallet_status = 'active';

-- Add index for finding active wallets by patient
CREATE INDEX idx_wallet_accounts_patient_active ON wallet_accounts(patient_id, wallet_status) WHERE wallet_status = 'active';

-- Create audit log for wallet card events
CREATE TABLE IF NOT EXISTS wallet_card_events (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    wallet_id UUID REFERENCES wallet_accounts(id),
    event_type TEXT NOT NULL CHECK (event_type IN ('created', 'reissued', 'pin_changed', 'pin_failed', 'blocked', 'unblocked')),
    event_data JSONB,
    performed_by UUID, -- staff user who performed action
    ip_address TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add comment for documentation
COMMENT ON COLUMN wallet_accounts.wallet_number IS '16-digit Be Well Reserve card number in format 6034 8XXX XXXX XXXX';
COMMENT ON COLUMN wallet_accounts.wallet_pin_hash IS 'Bcrypt hash of 4-6 digit PIN, never store raw PIN';
COMMENT ON COLUMN wallet_accounts.wallet_status IS 'active = usable, replaced = old card after reissue, blocked = security lockout';
COMMENT ON COLUMN wallet_accounts.replaced_by_wallet_id IS 'Links to new wallet when card is reissued';