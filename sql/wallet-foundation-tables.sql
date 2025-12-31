-- ===================================================================
-- Be Well Wallet Foundation Tables - DEV LAYER
-- ===================================================================
-- Purpose: Create unified wallet layer on top of existing systems
-- Status: DEV-ONLY foundation, not production critical yet
-- Created: November 19, 2025
-- 
-- IMPORTANT: This does NOT modify existing gift card or credits tables
-- These are NEW tables for the wallet orchestration layer
-- ===================================================================

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ===================================================================
-- 1. WALLET_ACCOUNTS
-- ===================================================================
-- One row per patient wallet in the unified system
-- Links to master_patients table following existing FK patterns

CREATE TABLE IF NOT EXISTS wallet_accounts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    -- Add foreign key constraint to master_patients (following existing pattern)
    CONSTRAINT fk_wallet_accounts_patient_id 
        FOREIGN KEY (patient_id) 
        REFERENCES master_patients(id) 
        ON DELETE CASCADE,
        
    -- Ensure one wallet per patient
    CONSTRAINT unique_wallet_per_patient UNIQUE (patient_id)
);

-- Index for fast patient lookups
CREATE INDEX IF NOT EXISTS idx_wallet_accounts_patient_id 
    ON wallet_accounts(patient_id);

-- ===================================================================
-- 2. WALLET_BALANCES  
-- ===================================================================
-- Current snapshot of balances by bucket for each wallet
-- This is the "fast read" table for dev console queries

CREATE TABLE IF NOT EXISTS wallet_balances (
    wallet_id UUID PRIMARY KEY,
    promo_cents INTEGER NOT NULL DEFAULT 0,
    purchased_cents INTEGER NOT NULL DEFAULT 0,
    gift_card_shadow_cents INTEGER NOT NULL DEFAULT 0, -- Future: gift card aggregation
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    -- Foreign key to wallet_accounts
    CONSTRAINT fk_wallet_balances_wallet_id 
        FOREIGN KEY (wallet_id) 
        REFERENCES wallet_accounts(id) 
        ON DELETE CASCADE,
        
    -- Ensure non-negative balances
    CONSTRAINT chk_promo_cents_non_negative CHECK (promo_cents >= 0),
    CONSTRAINT chk_purchased_cents_non_negative CHECK (purchased_cents >= 0),
    CONSTRAINT chk_gift_card_shadow_cents_non_negative CHECK (gift_card_shadow_cents >= 0)
);

-- ===================================================================
-- 3. WALLET_TRANSACTIONS
-- ===================================================================
-- Immutable ledger of all wallet activity orchestrated by this layer
-- This is the "source of truth" for auditing and balance reconstruction

CREATE TABLE IF NOT EXISTS wallet_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    wallet_id UUID NOT NULL,
    type TEXT NOT NULL, -- 'load_purchased', 'load_promo', 'spend', 'adjust'
    bucket TEXT NOT NULL, -- 'promo', 'purchased', 'gift_card'
    amount_cents INTEGER NOT NULL, -- positive for loads, negative for spends
    balance_promo_after INTEGER NOT NULL,
    balance_purchased_after INTEGER NOT NULL,
    balance_gift_card_after INTEGER NOT NULL,
    note TEXT,
    external_ref TEXT, -- POS ticket #, service ID, gift card code, etc.
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    -- Foreign key to wallet_accounts
    CONSTRAINT fk_wallet_transactions_wallet_id 
        FOREIGN KEY (wallet_id) 
        REFERENCES wallet_accounts(id) 
        ON DELETE CASCADE,
        
    -- Ensure valid transaction types
    CONSTRAINT chk_valid_type CHECK (
        type IN ('load_purchased', 'load_promo', 'spend', 'adjust', 'transfer')
    ),
    
    -- Ensure valid buckets
    CONSTRAINT chk_valid_bucket CHECK (
        bucket IN ('promo', 'purchased', 'gift_card', 'multiple')
    ),
    
    -- Ensure reasonable amount limits (prevent huge negative/positive amounts)
    CONSTRAINT chk_reasonable_amount CHECK (
        amount_cents BETWEEN -50000000 AND 50000000 -- -$500k to +$500k
    )
);

-- Indexes for transaction queries
CREATE INDEX IF NOT EXISTS idx_wallet_transactions_wallet_id 
    ON wallet_transactions(wallet_id);
    
CREATE INDEX IF NOT EXISTS idx_wallet_transactions_created_at 
    ON wallet_transactions(created_at DESC);
    
CREATE INDEX IF NOT EXISTS idx_wallet_transactions_type 
    ON wallet_transactions(type);
    
CREATE INDEX IF NOT EXISTS idx_wallet_transactions_external_ref 
    ON wallet_transactions(external_ref);

-- ===================================================================
-- 4. ROW LEVEL SECURITY (RLS) - DEV CONFIGURATION
-- ===================================================================
-- Enable RLS but allow service_role access for dev functions

-- Enable RLS on all wallet tables
ALTER TABLE wallet_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallet_balances ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallet_transactions ENABLE ROW LEVEL SECURITY;

-- Allow service_role full access (for backend functions)
CREATE POLICY "Allow service_role full access to wallet_accounts" 
    ON wallet_accounts FOR ALL 
    USING (auth.role() = 'service_role');

CREATE POLICY "Allow service_role full access to wallet_balances" 
    ON wallet_balances FOR ALL 
    USING (auth.role() = 'service_role');

CREATE POLICY "Allow service_role full access to wallet_transactions" 
    ON wallet_transactions FOR ALL 
    USING (auth.role() = 'service_role');

-- ===================================================================
-- 5. UPDATED_AT TRIGGER FUNCTIONS
-- ===================================================================
-- Auto-update the updated_at column on wallet_accounts and wallet_balances

-- Create or replace the trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to wallet_accounts
DROP TRIGGER IF EXISTS update_wallet_accounts_updated_at ON wallet_accounts;
CREATE TRIGGER update_wallet_accounts_updated_at
    BEFORE UPDATE ON wallet_accounts
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Apply trigger to wallet_balances  
DROP TRIGGER IF EXISTS update_wallet_balances_updated_at ON wallet_balances;
CREATE TRIGGER update_wallet_balances_updated_at
    BEFORE UPDATE ON wallet_balances
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- ===================================================================
-- 6. HELPER FUNCTIONS
-- ===================================================================

-- Function to get or create wallet for a patient
CREATE OR REPLACE FUNCTION get_or_create_wallet(p_patient_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_wallet_id UUID;
BEGIN
    -- Try to get existing wallet
    SELECT id INTO v_wallet_id 
    FROM wallet_accounts 
    WHERE patient_id = p_patient_id;
    
    -- Create wallet if it doesn't exist
    IF v_wallet_id IS NULL THEN
        INSERT INTO wallet_accounts (patient_id)
        VALUES (p_patient_id)
        RETURNING id INTO v_wallet_id;
        
        -- Create initial balance record
        INSERT INTO wallet_balances (wallet_id)
        VALUES (v_wallet_id);
    END IF;
    
    RETURN v_wallet_id;
END;
$$;

-- Function to get wallet balance summary
CREATE OR REPLACE FUNCTION get_wallet_summary(p_patient_id UUID)
RETURNS TABLE(
    wallet_id UUID,
    promo_cents INTEGER,
    purchased_cents INTEGER,
    gift_card_shadow_cents INTEGER,
    total_cents INTEGER,
    last_updated TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        wa.id as wallet_id,
        wb.promo_cents,
        wb.purchased_cents,
        wb.gift_card_shadow_cents,
        (wb.promo_cents + wb.purchased_cents + wb.gift_card_shadow_cents) as total_cents,
        wb.updated_at as last_updated
    FROM wallet_accounts wa
    JOIN wallet_balances wb ON wa.id = wb.wallet_id
    WHERE wa.patient_id = p_patient_id;
    
    -- If no wallet exists, return zeros
    IF NOT FOUND THEN
        RETURN QUERY
        SELECT 
            NULL::UUID as wallet_id,
            0 as promo_cents,
            0 as purchased_cents,
            0 as gift_card_shadow_cents,
            0 as total_cents,
            NOW() as last_updated;
    END IF;
END;
$$;

-- ===================================================================
-- 7. SAMPLE DEV DATA (OPTIONAL)
-- ===================================================================
-- Uncomment to create sample wallet data for testing

/*
-- Create sample patient if needed (replace with actual patient ID)
-- INSERT INTO master_patients (id, patient_id, first_name, last_name, email)
-- VALUES (
--     'f47ac10b-58cc-4372-a567-0e02b2c3d479',
--     'BW-2025-DEV01',
--     'Test',
--     'Patient',
--     'dev-patient@bewelltest.com'
-- ) ON CONFLICT (id) DO NOTHING;

-- Create sample wallet
-- SELECT get_or_create_wallet('f47ac10b-58cc-4372-a567-0e02b2c3d479');
*/

-- ===================================================================
-- 8. VERIFICATION QUERIES
-- ===================================================================
-- Run these to verify the tables were created correctly

-- Verify table creation
SELECT 
    schemaname,
    tablename,
    tableowner
FROM pg_tables 
WHERE tablename IN ('wallet_accounts', 'wallet_balances', 'wallet_transactions')
ORDER BY tablename;

-- Verify foreign key constraints
SELECT 
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
    AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY'
    AND tc.table_name IN ('wallet_accounts', 'wallet_balances', 'wallet_transactions')
ORDER BY tc.table_name, tc.constraint_name;

-- ===================================================================
-- INSTALLATION COMPLETE
-- ===================================================================
-- Next steps:
-- 1. Run this SQL in your Supabase SQL Editor
-- 2. Verify tables and constraints were created
-- 3. Test helper functions with sample data
-- 4. Build wallet API functions
-- 5. Create dev-wallet.html console
-- ===================================================================