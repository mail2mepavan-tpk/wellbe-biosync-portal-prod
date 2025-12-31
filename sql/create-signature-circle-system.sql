-- ==========================================
-- SIGNATURE CIRCLE AFFILIATE SYSTEM
-- Integrated with Master Patient Database
-- Version: 2.0
-- Date: 2025-08-27
-- ==========================================
-- The QR code serves DUAL purposes:
-- 1. Payment card with 10% discount + auto-reload
-- 2. Referral link for affiliate program
-- ==========================================

-- Add Signature Circle fields to master_patients table
ALTER TABLE master_patients
ADD COLUMN IF NOT EXISTS signature_circle_id TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS signature_circle_status TEXT DEFAULT 'inactive' CHECK (signature_circle_status IN ('active', 'inactive', 'suspended')),
ADD COLUMN IF NOT EXISTS signature_circle_joined_at TIMESTAMP,
ADD COLUMN IF NOT EXISTS signature_circle_referrer_id UUID REFERENCES master_patients(id),
ADD COLUMN IF NOT EXISTS signature_circle_qr_code TEXT,
ADD COLUMN IF NOT EXISTS signature_circle_referral_count INT DEFAULT 0,
ADD COLUMN IF NOT EXISTS signature_circle_total_earned DECIMAL(10,2) DEFAULT 0.00,
ADD COLUMN IF NOT EXISTS signature_circle_auto_reload BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS signature_circle_auto_reload_amount DECIMAL(10,2) DEFAULT 25.00,
ADD COLUMN IF NOT EXISTS signature_circle_auto_reload_threshold DECIMAL(10,2) DEFAULT 25.00;

-- Create index for fast lookups
CREATE INDEX IF NOT EXISTS idx_signature_circle_id ON master_patients(signature_circle_id) WHERE signature_circle_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_signature_circle_status ON master_patients(signature_circle_status) WHERE signature_circle_status = 'active';

-- Signature Circle referrals tracking table
CREATE TABLE IF NOT EXISTS signature_circle_referrals (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    referrer_id UUID NOT NULL REFERENCES master_patients(id),
    referred_id UUID NOT NULL REFERENCES master_patients(id),
    referral_date TIMESTAMP DEFAULT NOW(),
    referrer_credit_amount DECIMAL(10,2) DEFAULT 10.00,
    referred_credit_amount DECIMAL(10,2) DEFAULT 10.00,
    referrer_credit_applied BOOLEAN DEFAULT false,
    referred_credit_applied BOOLEAN DEFAULT false,
    referrer_transaction_id UUID,
    referred_transaction_id UUID,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'cancelled')),
    notes TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(referrer_id, referred_id)
);

-- Create indexes
CREATE INDEX idx_sc_referrals_referrer ON signature_circle_referrals(referrer_id);
CREATE INDEX idx_sc_referrals_referred ON signature_circle_referrals(referred_id);
CREATE INDEX idx_sc_referrals_status ON signature_circle_referrals(status);

-- Function to generate unique Signature Circle ID
CREATE OR REPLACE FUNCTION generate_signature_circle_id()
RETURNS TEXT AS $$
DECLARE
    v_id TEXT;
    v_exists BOOLEAN;
BEGIN
    LOOP
        -- Generate BSC-XXXX-XXXX format
        v_id := 'BSC-' || 
                UPPER(SUBSTRING(MD5(RANDOM()::TEXT), 1, 4)) || '-' ||
                UPPER(SUBSTRING(MD5(RANDOM()::TEXT), 1, 4));
        
        -- Check if it exists
        SELECT EXISTS(
            SELECT 1 FROM master_patients 
            WHERE signature_circle_id = v_id
        ) INTO v_exists;
        
        EXIT WHEN NOT v_exists;
    END LOOP;
    
    RETURN v_id;
END;
$$ LANGUAGE plpgsql;

-- Function to join Signature Circle
CREATE OR REPLACE FUNCTION join_signature_circle(
    p_patient_id UUID,
    p_referrer_code TEXT DEFAULT NULL,
    p_auto_reload BOOLEAN DEFAULT false,
    p_initial_balance DECIMAL DEFAULT 0.00
)
RETURNS TABLE (
    success BOOLEAN,
    message TEXT,
    signature_circle_id TEXT,
    referrer_bonus DECIMAL
) AS $$
DECLARE
    v_sc_id TEXT;
    v_referrer_id UUID;
    v_referral_id UUID;
    v_gift_card_id UUID;
BEGIN
    -- Check if already a member
    IF EXISTS(
        SELECT 1 FROM master_patients 
        WHERE id = p_patient_id 
        AND signature_circle_status = 'active'
    ) THEN
        RETURN QUERY SELECT 
            false, 
            'Already a Signature Circle member'::TEXT, 
            NULL::TEXT, 
            0.00::DECIMAL;
        RETURN;
    END IF;
    
    -- Generate unique ID
    v_sc_id := generate_signature_circle_id();
    
    -- Look up referrer if code provided
    IF p_referrer_code IS NOT NULL THEN
        SELECT id INTO v_referrer_id
        FROM master_patients
        WHERE signature_circle_id = p_referrer_code
        AND signature_circle_status = 'active';
    END IF;
    
    -- Update patient record
    UPDATE master_patients
    SET signature_circle_id = v_sc_id,
        signature_circle_status = 'active',
        signature_circle_joined_at = NOW(),
        signature_circle_referrer_id = v_referrer_id,
        signature_circle_qr_code = 'https://bewelllifestylecenters.com/join-signature-circle?ref=' || v_sc_id,
        signature_circle_auto_reload = p_auto_reload
    WHERE id = p_patient_id;
    
    -- Create or link gift card for Signature Circle
    -- This integrates with existing gift card system
    INSERT INTO gift_cards (
        card_number,
        card_type,
        original_value,
        balance,
        customer_name,
        customer_email,
        issued_by,
        notes,
        status
    )
    SELECT 
        v_sc_id, -- Use SC ID as card number
        'signature_circle',
        p_initial_balance,
        p_initial_balance,
        first_name || ' ' || last_name,
        email,
        'System',
        'Signature Circle membership card',
        'active'
    FROM master_patients
    WHERE id = p_patient_id
    RETURNING id INTO v_gift_card_id;
    
    -- Link gift card to patient
    INSERT INTO patient_gift_cards (
        patient_id,
        card_id,
        linked_by,
        is_primary,
        relationship
    ) VALUES (
        p_patient_id,
        v_gift_card_id,
        'System',
        true,
        'owner'
    );
    
    -- Process referral if applicable
    IF v_referrer_id IS NOT NULL THEN
        -- Create referral record
        INSERT INTO signature_circle_referrals (
            referrer_id,
            referred_id
        ) VALUES (
            v_referrer_id,
            p_patient_id
        ) RETURNING id INTO v_referral_id;
        
        -- Apply credits
        PERFORM apply_referral_credits(v_referral_id);
        
        -- Update referrer's count
        UPDATE master_patients
        SET signature_circle_referral_count = signature_circle_referral_count + 1
        WHERE id = v_referrer_id;
        
        RETURN QUERY SELECT 
            true, 
            'Welcome to Signature Circle! You and your referrer each received $10!'::TEXT, 
            v_sc_id, 
            10.00::DECIMAL;
    ELSE
        RETURN QUERY SELECT 
            true, 
            'Welcome to Signature Circle!'::TEXT, 
            v_sc_id, 
            0.00::DECIMAL;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to apply referral credits
CREATE OR REPLACE FUNCTION apply_referral_credits(p_referral_id UUID)
RETURNS VOID AS $$
DECLARE
    v_referral RECORD;
    v_referrer_card_id UUID;
    v_referred_card_id UUID;
    v_referrer_trans_id UUID;
    v_referred_trans_id UUID;
BEGIN
    -- Get referral details
    SELECT * INTO v_referral
    FROM signature_circle_referrals
    WHERE id = p_referral_id;
    
    -- Get gift card IDs
    SELECT gc.id INTO v_referrer_card_id
    FROM gift_cards gc
    JOIN patient_gift_cards pgc ON gc.id = pgc.card_id
    WHERE pgc.patient_id = v_referral.referrer_id
    AND gc.card_type = 'signature_circle'
    AND pgc.is_primary = true
    LIMIT 1;
    
    SELECT gc.id INTO v_referred_card_id
    FROM gift_cards gc
    JOIN patient_gift_cards pgc ON gc.id = pgc.card_id
    WHERE pgc.patient_id = v_referral.referred_id
    AND gc.card_type = 'signature_circle'
    AND pgc.is_primary = true
    LIMIT 1;
    
    -- Apply referrer credit
    IF v_referrer_card_id IS NOT NULL AND NOT v_referral.referrer_credit_applied THEN
        INSERT INTO gift_card_transactions (
            card_id,
            transaction_type,
            amount,
            balance_before,
            balance_after,
            description,
            staff_member
        )
        SELECT 
            v_referrer_card_id,
            'referral_bonus',
            v_referral.referrer_credit_amount,
            balance,
            balance + v_referral.referrer_credit_amount,
            'Referral bonus for bringing in new member',
            'System'
        FROM gift_cards
        WHERE id = v_referrer_card_id
        RETURNING id INTO v_referrer_trans_id;
        
        -- Update card balance
        UPDATE gift_cards
        SET balance = balance + v_referral.referrer_credit_amount
        WHERE id = v_referrer_card_id;
        
        -- Update referrer's total earned
        UPDATE master_patients
        SET signature_circle_total_earned = signature_circle_total_earned + v_referral.referrer_credit_amount
        WHERE id = v_referral.referrer_id;
    END IF;
    
    -- Apply referred credit
    IF v_referred_card_id IS NOT NULL AND NOT v_referral.referred_credit_applied THEN
        INSERT INTO gift_card_transactions (
            card_id,
            transaction_type,
            amount,
            balance_before,
            balance_after,
            description,
            staff_member
        )
        SELECT 
            v_referred_card_id,
            'referral_welcome',
            v_referral.referred_credit_amount,
            balance,
            balance + v_referral.referred_credit_amount,
            'Welcome bonus from referral',
            'System'
        FROM gift_cards
        WHERE id = v_referred_card_id
        RETURNING id INTO v_referred_trans_id;
        
        -- Update card balance
        UPDATE gift_cards
        SET balance = balance + v_referral.referred_credit_amount
        WHERE id = v_referred_card_id;
    END IF;
    
    -- Mark referral as completed
    UPDATE signature_circle_referrals
    SET status = 'completed',
        referrer_credit_applied = true,
        referred_credit_applied = true,
        referrer_transaction_id = v_referrer_trans_id,
        referred_transaction_id = v_referred_trans_id
    WHERE id = p_referral_id;
END;
$$ LANGUAGE plpgsql;

-- Function to generate QR code data
CREATE OR REPLACE FUNCTION get_signature_circle_qr_data(p_patient_id UUID)
RETURNS TABLE (
    qr_code_url TEXT,
    signature_circle_id TEXT,
    member_name TEXT,
    referral_count INT,
    total_earned DECIMAL
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        signature_circle_qr_code,
        signature_circle_id,
        first_name || ' ' || last_name,
        signature_circle_referral_count,
        signature_circle_total_earned
    FROM master_patients
    WHERE id = p_patient_id
    AND signature_circle_status = 'active';
END;
$$ LANGUAGE plpgsql;

-- View for member dashboard
CREATE OR REPLACE VIEW signature_circle_dashboard AS
SELECT 
    mp.id,
    mp.signature_circle_id,
    mp.first_name || ' ' || last_name as member_name,
    mp.email,
    mp.signature_circle_joined_at as joined_date,
    mp.signature_circle_referral_count as referrals,
    mp.signature_circle_total_earned as total_earned,
    mp.signature_circle_auto_reload as auto_reload_enabled,
    gc.balance as current_balance,
    gc.card_number,
    (
        SELECT COUNT(*) 
        FROM signature_circle_referrals 
        WHERE referrer_id = mp.id 
        AND created_at > NOW() - INTERVAL '30 days'
    ) as referrals_last_30_days,
    (
        SELECT COALESCE(SUM(referrer_credit_amount), 0)
        FROM signature_circle_referrals 
        WHERE referrer_id = mp.id 
        AND created_at > NOW() - INTERVAL '30 days'
        AND referrer_credit_applied = true
    ) as earned_last_30_days
FROM master_patients mp
LEFT JOIN patient_gift_cards pgc ON mp.id = pgc.patient_id AND pgc.is_primary = true
LEFT JOIN gift_cards gc ON pgc.card_id = gc.id AND gc.card_type = 'signature_circle'
WHERE mp.signature_circle_status = 'active';

-- Auto-reload trigger function
CREATE OR REPLACE FUNCTION check_auto_reload()
RETURNS TRIGGER AS $$
DECLARE
    v_patient RECORD;
BEGIN
    -- Only check on balance decrease
    IF NEW.balance < OLD.balance THEN
        -- Get patient info
        SELECT mp.* INTO v_patient
        FROM master_patients mp
        JOIN patient_gift_cards pgc ON mp.id = pgc.patient_id
        WHERE pgc.card_id = NEW.id
        AND mp.signature_circle_auto_reload = true
        AND mp.signature_circle_status = 'active';
        
        -- Check if reload needed
        IF FOUND AND NEW.balance < v_patient.signature_circle_auto_reload_threshold THEN
            -- Create auto-reload transaction
            INSERT INTO gift_card_transactions (
                card_id,
                transaction_type,
                amount,
                balance_before,
                balance_after,
                description,
                staff_member,
                payment_method,
                auto_reload
            ) VALUES (
                NEW.id,
                'reload',
                v_patient.signature_circle_auto_reload_amount,
                NEW.balance,
                NEW.balance + v_patient.signature_circle_auto_reload_amount,
                'Automatic reload - balance below $' || v_patient.signature_circle_auto_reload_threshold,
                'System',
                'stripe_auto',
                true
            );
            
            -- Update balance
            NEW.balance := NEW.balance + v_patient.signature_circle_auto_reload_amount;
            
            -- TODO: Trigger Stripe payment processing
            -- This would integrate with your Stripe webhook system
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create auto-reload trigger
CREATE TRIGGER signature_circle_auto_reload
BEFORE UPDATE ON gift_cards
FOR EACH ROW
WHEN (NEW.card_type = 'signature_circle')
EXECUTE FUNCTION check_auto_reload();

-- Grant permissions
GRANT SELECT ON signature_circle_dashboard TO authenticated;
GRANT EXECUTE ON FUNCTION join_signature_circle TO authenticated;
GRANT EXECUTE ON FUNCTION get_signature_circle_qr_data TO authenticated;

-- Function to process Signature Circle checkout with automatic 10% discount
CREATE OR REPLACE FUNCTION process_signature_circle_checkout(
    p_patient_id UUID,
    p_original_amount DECIMAL,
    p_location TEXT,
    p_staff_member TEXT,
    p_services TEXT[],
    p_practitioners TEXT[] DEFAULT NULL
)
RETURNS TABLE (
    success BOOLEAN,
    message TEXT,
    discount_amount DECIMAL,
    final_amount DECIMAL,
    amount_paid DECIMAL,
    remaining_to_pay DECIMAL,
    cards_used JSONB
) AS $$
DECLARE
    v_is_member BOOLEAN;
    v_discount_amount DECIMAL;
    v_final_amount DECIMAL;
    v_checkout_result RECORD;
BEGIN
    -- Check if patient is active Signature Circle member
    SELECT EXISTS(
        SELECT 1 FROM master_patients 
        WHERE id = p_patient_id 
        AND signature_circle_status = 'active'
    ) INTO v_is_member;
    
    IF NOT v_is_member THEN
        RETURN QUERY SELECT 
            false, 
            'Not a Signature Circle member'::TEXT,
            0.00::DECIMAL,
            p_original_amount::DECIMAL,
            0.00::DECIMAL,
            p_original_amount::DECIMAL,
            '[]'::JSONB;
        RETURN;
    END IF;
    
    -- Calculate 10% discount
    v_discount_amount := p_original_amount * 0.10;
    v_final_amount := p_original_amount - v_discount_amount;
    
    -- Process payment using gift card checkout function
    SELECT * INTO v_checkout_result
    FROM process_gift_card_checkout(
        p_patient_id,
        v_final_amount,
        p_location,
        p_staff_member,
        p_services,
        p_practitioners,
        true -- use primary card
    );
    
    -- Return results with discount info
    RETURN QUERY SELECT 
        v_checkout_result.success,
        'Signature Circle 10% discount applied. ' || v_checkout_result.message,
        v_discount_amount,
        v_final_amount,
        v_checkout_result.amount_paid,
        v_checkout_result.remaining_to_pay,
        v_checkout_result.cards_used;
END;
$$ LANGUAGE plpgsql;

-- Sample queries for testing
/*
-- Join Signature Circle without referral
SELECT * FROM join_signature_circle(
    'patient-uuid-here'::UUID,
    NULL,
    true,
    50.00
);

-- Join with referral
SELECT * FROM join_signature_circle(
    'new-patient-uuid'::UUID,
    'BSC-A7B2-X9K4',
    true,
    0.00
);

-- Get member's QR code data
SELECT * FROM get_signature_circle_qr_data('patient-uuid-here'::UUID);

-- Process Signature Circle checkout with 10% discount
SELECT * FROM process_signature_circle_checkout(
    'patient-uuid-here'::UUID,
    100.00, -- original amount
    'Birmingham',
    'John Doe',
    ARRAY['Adjustment', 'Massage']
);
*/