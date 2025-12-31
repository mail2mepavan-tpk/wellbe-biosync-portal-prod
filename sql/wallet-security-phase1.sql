-- ============================================================
-- Be Well Wallet Security Hardening - Phase 1
-- PIN retry tracking + lockouts + auth attempt logging
-- Date: November 23, 2025
-- ============================================================

BEGIN;

-- 1) Auth attempt log table
CREATE TABLE IF NOT EXISTS wallet_auth_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet_number TEXT NOT NULL,
    ip_address TEXT,
    user_agent TEXT,
    attempted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    success BOOLEAN NOT NULL,
    failure_reason TEXT,
    wallet_id UUID
);

CREATE INDEX IF NOT EXISTS idx_wallet_auth_attempts_wallet_number
    ON wallet_auth_attempts(wallet_number);

CREATE INDEX IF NOT EXISTS idx_wallet_auth_attempts_attempted_at
    ON wallet_auth_attempts(attempted_at);

CREATE INDEX IF NOT EXISTS idx_wallet_auth_attempts_wallet_id
    ON wallet_auth_attempts(wallet_id);

-- 2) Security columns on wallet_accounts
-- NOTE: using IF NOT EXISTS so this is non-breaking and re-runnable
ALTER TABLE wallet_accounts
    ADD COLUMN IF NOT EXISTS pin_retry_count INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS locked_until TIMESTAMPTZ NULL,
    ADD COLUMN IF NOT EXISTS last_pin_change_at TIMESTAMPTZ NULL,
    ADD COLUMN IF NOT EXISTS last_auth_at TIMESTAMPTZ NULL;

CREATE INDEX IF NOT EXISTS idx_wallet_accounts_locked_until
    ON wallet_accounts(locked_until);

COMMIT;