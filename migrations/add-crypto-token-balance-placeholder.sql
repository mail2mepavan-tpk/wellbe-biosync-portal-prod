-- Migration: Add crypto token balance placeholder to wallet system
-- Date: 2025-11-21
-- Purpose: Future-proof the wallet architecture for blockchain integration

-- Add crypto_token_balance to wallet_balances table
ALTER TABLE wallet_balances 
ADD COLUMN IF NOT EXISTS crypto_token_balance BIGINT DEFAULT 0;

-- Add index for performance
CREATE INDEX IF NOT EXISTS idx_wallet_balances_crypto 
ON wallet_balances(crypto_token_balance) 
WHERE crypto_token_balance > 0;

-- Update the patient_wallet_summary view to include crypto balance
CREATE OR REPLACE VIEW patient_wallet_summary AS
SELECT 
    mp.id as patient_id,
    mp.first_name,
    mp.last_name,
    mp.email,
    mp.phone,
    COALESCE(wb.promo_cents, 0) as promo_balance,
    COALESCE(wb.purchased_cents, 0) as purchased_balance,
    COALESCE(wb.gift_card_shadow_cents, 0) as gift_card_balance,
    COALESCE(wb.crypto_token_balance, 0) as crypto_balance,
    COALESCE(wb.promo_cents, 0) + 
    COALESCE(wb.purchased_cents, 0) + 
    COALESCE(wb.gift_card_shadow_cents, 0) + 
    COALESCE(wb.crypto_token_balance, 0) as total_balance,
    wb.last_modified,
    wa.created_at as wallet_created_at,
    wa.status as wallet_status
FROM 
    master_patients mp
    LEFT JOIN wallet_accounts wa ON mp.id = wa.patient_id
    LEFT JOIN wallet_balances wb ON wa.id = wb.wallet_id
WHERE 
    wa.status = 'active';

-- Add comment explaining the field
COMMENT ON COLUMN wallet_balances.crypto_token_balance IS 
'Placeholder for future blockchain token balance. Will map to on-chain token balance when crypto integration is implemented. Uses same unit as cents for consistency (1 token = 100 units).';

-- Create a function to handle crypto balance updates (placeholder for future use)
CREATE OR REPLACE FUNCTION update_crypto_balance(
    p_wallet_id UUID,
    p_amount BIGINT,
    p_operation TEXT -- 'add' or 'subtract'
) RETURNS wallet_balances AS $$
DECLARE
    v_balance wallet_balances;
BEGIN
    -- This is a placeholder function for future crypto integration
    -- Currently just updates the balance like other buckets
    
    IF p_operation = 'add' THEN
        UPDATE wallet_balances 
        SET crypto_token_balance = crypto_token_balance + p_amount,
            last_modified = CURRENT_TIMESTAMP
        WHERE wallet_id = p_wallet_id
        RETURNING * INTO v_balance;
    ELSIF p_operation = 'subtract' THEN
        UPDATE wallet_balances 
        SET crypto_token_balance = crypto_token_balance - p_amount,
            last_modified = CURRENT_TIMESTAMP
        WHERE wallet_id = p_wallet_id 
        AND crypto_token_balance >= p_amount
        RETURNING * INTO v_balance;
        
        IF v_balance IS NULL THEN
            RAISE EXCEPTION 'Insufficient crypto balance';
        END IF;
    ELSE
        RAISE EXCEPTION 'Invalid operation. Use "add" or "subtract"';
    END IF;
    
    RETURN v_balance;
END;
$$ LANGUAGE plpgsql;

-- Add crypto transaction type to the transaction types
DO $$ 
BEGIN
    -- Check if we need to add the crypto transaction types
    IF NOT EXISTS (
        SELECT 1 FROM wallet_transactions 
        WHERE transaction_type IN ('crypto_deposit', 'crypto_withdrawal', 'crypto_spend')
        LIMIT 1
    ) THEN
        -- Add comment about future transaction types
        COMMENT ON COLUMN wallet_transactions.transaction_type IS 
        'Transaction types: load_purchased, load_promo, spend, adjustment, crypto_deposit, crypto_withdrawal, crypto_spend';
    END IF;
END $$;

-- Create an audit log for future crypto operations
CREATE TABLE IF NOT EXISTS crypto_wallet_audit (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    wallet_id UUID REFERENCES wallet_accounts(id),
    patient_id UUID REFERENCES master_patients(id),
    operation TEXT NOT NULL, -- 'sync_to_chain', 'sync_from_chain', 'convert_to_token', etc.
    amount BIGINT,
    blockchain_tx_hash TEXT, -- Future: actual blockchain transaction hash
    blockchain_address TEXT, -- Future: wallet address on chain
    status TEXT DEFAULT 'pending', -- pending, confirmed, failed
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    created_by TEXT
);

-- Index for audit lookups
CREATE INDEX IF NOT EXISTS idx_crypto_wallet_audit_patient 
ON crypto_wallet_audit(patient_id);

CREATE INDEX IF NOT EXISTS idx_crypto_wallet_audit_status 
ON crypto_wallet_audit(status) 
WHERE status = 'pending';

-- Grant permissions (adjust based on your roles)
GRANT SELECT ON crypto_wallet_audit TO authenticated;
GRANT ALL ON crypto_wallet_audit TO service_role;

-- Success message
DO $$ 
BEGIN
    RAISE NOTICE 'Crypto token balance placeholder added successfully. The wallet system is now future-proofed for blockchain integration.';
END $$;