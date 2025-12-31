-- Be Well Reserve System Transaction Functions
-- Provides atomic transaction support with rollback capability

-- Function to begin a reserve transaction
CREATE OR REPLACE FUNCTION begin_reserve_transaction(transaction_id TEXT)
RETURNS JSONB AS $$
BEGIN
    -- Create savepoint for this transaction
    EXECUTE format('SAVEPOINT %I', transaction_id);
    
    -- Log transaction start
    INSERT INTO transaction_log (
        transaction_id,
        status,
        started_at
    ) VALUES (
        transaction_id,
        'pending',
        NOW()
    ) ON CONFLICT (transaction_id) DO NOTHING;
    
    RETURN jsonb_build_object(
        'success', true,
        'transaction_id', transaction_id,
        'started_at', NOW()
    );
END;
$$ LANGUAGE plpgsql;

-- Function to commit a reserve transaction
CREATE OR REPLACE FUNCTION commit_reserve_transaction(transaction_id TEXT)
RETURNS JSONB AS $$
BEGIN
    -- Release the savepoint (commits the transaction)
    EXECUTE format('RELEASE SAVEPOINT %I', transaction_id);
    
    -- Update transaction log
    UPDATE transaction_log
    SET 
        status = 'committed',
        completed_at = NOW()
    WHERE transaction_log.transaction_id = commit_reserve_transaction.transaction_id;
    
    RETURN jsonb_build_object(
        'success', true,
        'transaction_id', transaction_id,
        'committed_at', NOW()
    );
EXCEPTION
    WHEN OTHERS THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', SQLERRM
        );
END;
$$ LANGUAGE plpgsql;

-- Function to rollback a reserve transaction
CREATE OR REPLACE FUNCTION rollback_reserve_transaction(transaction_id TEXT)
RETURNS JSONB AS $$
BEGIN
    -- Rollback to the savepoint
    EXECUTE format('ROLLBACK TO SAVEPOINT %I', transaction_id);
    
    -- Update transaction log
    UPDATE transaction_log
    SET 
        status = 'rolled_back',
        completed_at = NOW()
    WHERE transaction_log.transaction_id = rollback_reserve_transaction.transaction_id;
    
    RETURN jsonb_build_object(
        'success', true,
        'transaction_id', transaction_id,
        'rolled_back_at', NOW()
    );
EXCEPTION
    WHEN OTHERS THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', SQLERRM
        );
END;
$$ LANGUAGE plpgsql;

-- Create transaction log table if not exists
CREATE TABLE IF NOT EXISTS transaction_log (
    transaction_id TEXT PRIMARY KEY,
    status TEXT NOT NULL CHECK (status IN ('pending', 'committed', 'rolled_back', 'failed')),
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    metadata JSONB DEFAULT '{}'::jsonb
);

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_transaction_log_status ON transaction_log(status);
CREATE INDEX IF NOT EXISTS idx_transaction_log_started_at ON transaction_log(started_at);

-- Create idempotency keys table if not exists
CREATE TABLE IF NOT EXISTS idempotency_keys (
    key TEXT NOT NULL,
    service TEXT NOT NULL,
    result JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (key, service)
);

-- Index for cleanup
CREATE INDEX IF NOT EXISTS idx_idempotency_keys_created_at ON idempotency_keys(created_at);

-- Function to cleanup old idempotency keys (run daily)
CREATE OR REPLACE FUNCTION cleanup_old_idempotency_keys()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM idempotency_keys
    WHERE created_at < NOW() - INTERVAL '24 hours';
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Create reserve audit log table if not exists
CREATE TABLE IF NOT EXISTS reserve_audit_log (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    wallet_id UUID,
    patient_id UUID,
    action TEXT NOT NULL,
    direction TEXT,
    bucket TEXT,
    amount_cents INTEGER,
    reason TEXT,
    staff_id UUID,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for audit log
CREATE INDEX IF NOT EXISTS idx_reserve_audit_wallet_id ON reserve_audit_log(wallet_id);
CREATE INDEX IF NOT EXISTS idx_reserve_audit_patient_id ON reserve_audit_log(patient_id);
CREATE INDEX IF NOT EXISTS idx_reserve_audit_staff_id ON reserve_audit_log(staff_id);
CREATE INDEX IF NOT EXISTS idx_reserve_audit_created_at ON reserve_audit_log(created_at);

-- Function to get daily spending total for a wallet
CREATE OR REPLACE FUNCTION get_wallet_daily_spending(wallet_id_param UUID)
RETURNS INTEGER AS $$
DECLARE
    total_spent INTEGER;
BEGIN
    SELECT COALESCE(SUM(ABS(amount_cents)), 0)
    INTO total_spent
    FROM wallet_transactions
    WHERE wallet_id = wallet_id_param
    AND amount_cents < 0  -- Negative amounts are spends
    AND created_at >= CURRENT_DATE
    AND created_at < CURRENT_DATE + INTERVAL '1 day';
    
    RETURN total_spent;
END;
$$ LANGUAGE plpgsql;

-- Grant necessary permissions
GRANT EXECUTE ON FUNCTION begin_reserve_transaction(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION commit_reserve_transaction(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION rollback_reserve_transaction(TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION get_wallet_daily_spending(UUID) TO authenticated;

-- Grant table permissions
GRANT SELECT, INSERT ON transaction_log TO authenticated;
GRANT SELECT, INSERT, DELETE ON idempotency_keys TO authenticated;
GRANT SELECT, INSERT ON reserve_audit_log TO authenticated;