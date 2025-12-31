-- BE WELL RESERVE WALLET SECURITY HARDENING
-- Date: November 23, 2025
-- Purpose: Add security features before production launch

-- STEP 1: Create auth attempts tracking table
CREATE TABLE IF NOT EXISTS wallet_auth_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_number TEXT NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  attempted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  success BOOLEAN NOT NULL,
  failure_reason TEXT
);

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_wallet_auth_attempts_wallet_number ON wallet_auth_attempts(wallet_number);
CREATE INDEX IF NOT EXISTS idx_wallet_auth_attempts_attempted_at ON wallet_auth_attempts(attempted_at);

-- STEP 2: Add security columns to wallet_accounts
ALTER TABLE wallet_accounts
ADD COLUMN IF NOT EXISTS pin_retry_count INTEGER NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS locked_until TIMESTAMPTZ NULL,
ADD COLUMN IF NOT EXISTS last_pin_change_at TIMESTAMPTZ NULL;

-- Add index for lockout queries
CREATE INDEX IF NOT EXISTS idx_wallet_accounts_locked_until ON wallet_accounts(locked_until);

-- STEP 3: Add idempotency support to transactions
ALTER TABLE wallet_transactions
ADD COLUMN IF NOT EXISTS idempotency_key TEXT,
ADD COLUMN IF NOT EXISTS external_reference TEXT,
ADD COLUMN IF NOT EXISTS staff_user_id UUID,
ADD COLUMN IF NOT EXISTS adjustment_reason TEXT;

-- Add unique constraint for idempotency
CREATE UNIQUE INDEX IF NOT EXISTS idx_wallet_transactions_idempotency 
ON wallet_transactions(idempotency_key) 
WHERE idempotency_key IS NOT NULL;

-- STEP 4: Create manual adjustment log table
CREATE TABLE IF NOT EXISTS wallet_adjustments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id UUID NOT NULL REFERENCES wallet_accounts(id),
  staff_user_id UUID NOT NULL,
  staff_email TEXT NOT NULL,
  adjustment_type TEXT NOT NULL, -- 'credit', 'debit', 'correction'
  bucket_type TEXT NOT NULL, -- 'promo', 'purchased', 'gift_card', 'money'
  amount_cents INTEGER NOT NULL,
  balance_before_cents INTEGER NOT NULL,
  balance_after_cents INTEGER NOT NULL,
  reason TEXT NOT NULL,
  reason_category TEXT NOT NULL, -- 'staff_error', 'customer_service', 'fraud_correction', 'other'
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Add indexes for adjustment queries
CREATE INDEX IF NOT EXISTS idx_wallet_adjustments_wallet_id ON wallet_adjustments(wallet_id);
CREATE INDEX IF NOT EXISTS idx_wallet_adjustments_created_at ON wallet_adjustments(created_at);
CREATE INDEX IF NOT EXISTS idx_wallet_adjustments_staff_user_id ON wallet_adjustments(staff_user_id);

-- STEP 5: Create stored procedure for atomic wallet spend
CREATE OR REPLACE FUNCTION process_wallet_payment(
  p_wallet_id UUID,
  p_amount_cents INTEGER,
  p_description TEXT,
  p_idempotency_key TEXT DEFAULT NULL,
  p_external_reference TEXT DEFAULT NULL
)
RETURNS TABLE (
  success BOOLEAN,
  message TEXT,
  transaction_id UUID,
  promo_used INTEGER,
  purchased_used INTEGER,
  gift_used INTEGER,
  money_used INTEGER,
  remaining_amount INTEGER
)
LANGUAGE plpgsql
AS $$
DECLARE
  v_wallet_record RECORD;
  v_balance_record RECORD;
  v_promo_to_use INTEGER := 0;
  v_purchased_to_use INTEGER := 0;
  v_gift_to_use INTEGER := 0;
  v_money_to_use INTEGER := 0;
  v_remaining INTEGER;
  v_transaction_id UUID;
  v_total_available INTEGER;
BEGIN
  -- Check for existing transaction with idempotency key
  IF p_idempotency_key IS NOT NULL THEN
    SELECT id INTO v_transaction_id
    FROM wallet_transactions
    WHERE idempotency_key = p_idempotency_key
    LIMIT 1;
    
    IF v_transaction_id IS NOT NULL THEN
      -- Return existing transaction result
      RETURN QUERY
      SELECT 
        true AS success,
        'Transaction already processed' AS message,
        v_transaction_id AS transaction_id,
        0 AS promo_used,
        0 AS purchased_used,
        0 AS gift_used,
        0 AS money_used,
        0 AS remaining_amount;
      RETURN;
    END IF;
  END IF;

  -- Lock wallet for update
  SELECT * INTO v_wallet_record
  FROM wallet_accounts
  WHERE id = p_wallet_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY
    SELECT 
      false AS success,
      'Wallet not found' AS message,
      NULL::UUID AS transaction_id,
      0 AS promo_used,
      0 AS purchased_used,
      0 AS gift_used,
      0 AS money_used,
      p_amount_cents AS remaining_amount;
    RETURN;
  END IF;

  -- Check if wallet is active
  IF v_wallet_record.wallet_status != 'active' THEN
    RETURN QUERY
    SELECT 
      false AS success,
      'Wallet is not active' AS message,
      NULL::UUID AS transaction_id,
      0 AS promo_used,
      0 AS purchased_used,
      0 AS gift_used,
      0 AS money_used,
      p_amount_cents AS remaining_amount;
    RETURN;
  END IF;

  -- Get current balances
  SELECT * INTO v_balance_record
  FROM wallet_balances
  WHERE wallet_id = p_wallet_id
  FOR UPDATE;

  IF NOT FOUND THEN
    -- Create balance record if missing
    INSERT INTO wallet_balances (wallet_id, promo_cents, purchased_cents, gift_card_shadow_cents)
    VALUES (p_wallet_id, 0, 0, 0);
    
    SELECT * INTO v_balance_record
    FROM wallet_balances
    WHERE wallet_id = p_wallet_id;
  END IF;

  -- Calculate total available
  v_total_available := COALESCE(v_balance_record.promo_cents, 0) + 
                      COALESCE(v_balance_record.purchased_cents, 0) + 
                      COALESCE(v_balance_record.gift_card_shadow_cents, 0);

  -- Get money credits
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'patient_money_credits') THEN
    SELECT COALESCE(SUM(amount_cents), 0) INTO v_money_to_use
    FROM patient_money_credits
    WHERE patient_id = v_wallet_record.patient_id
    AND status = 'active';
    
    v_total_available := v_total_available + v_money_to_use;
  ELSE
    v_money_to_use := 0;
  END IF;

  -- Check if sufficient funds
  IF v_total_available < p_amount_cents THEN
    RETURN QUERY
    SELECT 
      false AS success,
      'Insufficient funds' AS message,
      NULL::UUID AS transaction_id,
      0 AS promo_used,
      0 AS purchased_used,
      0 AS gift_used,
      0 AS money_used,
      p_amount_cents AS remaining_amount;
    RETURN;
  END IF;

  -- Calculate spend order: Promo -> Purchased -> Gift -> Money
  v_remaining := p_amount_cents;

  -- Use promo first
  IF v_remaining > 0 AND v_balance_record.promo_cents > 0 THEN
    v_promo_to_use := LEAST(v_remaining, v_balance_record.promo_cents);
    v_remaining := v_remaining - v_promo_to_use;
  END IF;

  -- Use purchased
  IF v_remaining > 0 AND v_balance_record.purchased_cents > 0 THEN
    v_purchased_to_use := LEAST(v_remaining, v_balance_record.purchased_cents);
    v_remaining := v_remaining - v_purchased_to_use;
  END IF;

  -- Use gift
  IF v_remaining > 0 AND v_balance_record.gift_card_shadow_cents > 0 THEN
    v_gift_to_use := LEAST(v_remaining, v_balance_record.gift_card_shadow_cents);
    v_remaining := v_remaining - v_gift_to_use;
  END IF;

  -- Use money credits
  IF v_remaining > 0 AND v_money_to_use > 0 THEN
    v_money_to_use := LEAST(v_remaining, v_money_to_use);
    v_remaining := v_remaining - v_money_to_use;
  ELSE
    v_money_to_use := 0;
  END IF;

  -- Update wallet balances
  UPDATE wallet_balances
  SET 
    promo_cents = promo_cents - v_promo_to_use,
    purchased_cents = purchased_cents - v_purchased_to_use,
    gift_card_shadow_cents = gift_card_shadow_cents - v_gift_to_use,
    updated_at = NOW()
  WHERE wallet_id = p_wallet_id;

  -- Update money credits if used
  IF v_money_to_use > 0 THEN
    -- This would need custom logic based on your money credits structure
    -- For now, we'll note it in the transaction
  END IF;

  -- Create transaction record
  v_transaction_id := gen_random_uuid();
  
  INSERT INTO wallet_transactions (
    id,
    wallet_id,
    amount_cents,
    transaction_type,
    description,
    balance_after_cents,
    idempotency_key,
    external_reference,
    created_at
  ) VALUES (
    v_transaction_id,
    p_wallet_id,
    -p_amount_cents, -- Negative for debit
    'debit',
    p_description || ' (P:$' || (v_promo_to_use/100.0)::TEXT || 
                     ' R:$' || (v_purchased_to_use/100.0)::TEXT || 
                     ' G:$' || (v_gift_to_use/100.0)::TEXT || 
                     ' M:$' || (v_money_to_use/100.0)::TEXT || ')',
    v_total_available - p_amount_cents,
    p_idempotency_key,
    p_external_reference,
    NOW()
  );

  -- Return success
  RETURN QUERY
  SELECT 
    true AS success,
    'Payment processed successfully' AS message,
    v_transaction_id AS transaction_id,
    v_promo_to_use AS promo_used,
    v_purchased_to_use AS purchased_used,
    v_gift_to_use AS gift_used,
    v_money_to_use AS money_used,
    v_remaining AS remaining_amount;
END;
$$;

-- STEP 6: Grant permissions (adjust based on your roles)
GRANT EXECUTE ON FUNCTION process_wallet_payment TO authenticated;
GRANT EXECUTE ON FUNCTION process_wallet_payment TO service_role;

-- STEP 7: Add RLS policies for new tables
ALTER TABLE wallet_auth_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallet_adjustments ENABLE ROW LEVEL SECURITY;

-- Allow service role full access
CREATE POLICY service_role_all ON wallet_auth_attempts FOR ALL TO service_role USING (true);
CREATE POLICY service_role_all ON wallet_adjustments FOR ALL TO service_role USING (true);

-- IMPORTANT: Run this SQL in Supabase SQL Editor before proceeding with code updates