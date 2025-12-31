-- ==========================================
-- SIGNATURE CIRCLE COMMISSION SYSTEM
-- Adds 10% commission tracking for referrals
-- Version: 1.0
-- Date: 2025-08-27
-- ==========================================

-- Add commission tracking fields to referrals table
ALTER TABLE signature_circle_referrals
ADD COLUMN IF NOT EXISTS lifetime_purchases DECIMAL(10,2) DEFAULT 0.00,
ADD COLUMN IF NOT EXISTS lifetime_commission_earned DECIMAL(10,2) DEFAULT 0.00,
ADD COLUMN IF NOT EXISTS last_purchase_date TIMESTAMP,
ADD COLUMN IF NOT EXISTS total_transactions INT DEFAULT 0;

-- Create commission transactions table
CREATE TABLE IF NOT EXISTS signature_circle_commissions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    referral_id UUID NOT NULL REFERENCES signature_circle_referrals(id),
    transaction_date TIMESTAMP DEFAULT NOW(),
    purchase_amount DECIMAL(10,2) NOT NULL,
    commission_rate DECIMAL(5,2) DEFAULT 10.00, -- 10%
    commission_amount DECIMAL(10,2) NOT NULL,
    purchase_description TEXT,
    location TEXT,
    processed BOOLEAN DEFAULT false,
    processed_date TIMESTAMP,
    gift_card_transaction_id UUID,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_sc_commissions_referral ON signature_circle_commissions(referral_id);
CREATE INDEX idx_sc_commissions_date ON signature_circle_commissions(transaction_date);
CREATE INDEX idx_sc_commissions_processed ON signature_circle_commissions(processed);

-- Function to process commission when purchase is made
CREATE OR REPLACE FUNCTION process_signature_circle_commission(
    p_patient_id UUID,
    p_purchase_amount DECIMAL,
    p_description TEXT,
    p_location TEXT
)
RETURNS TABLE (
    commission_applied BOOLEAN,
    commission_amount DECIMAL,
    referrer_name TEXT
) AS $$
DECLARE
    v_referral RECORD;
    v_commission_amount DECIMAL;
    v_referrer_card_id UUID;
    v_trans_id UUID;
    v_commission_id UUID;
BEGIN
    -- Check if this patient was referred by someone
    SELECT 
        r.*,
        mp.first_name || ' ' || mp.last_name as referrer_name
    INTO v_referral
    FROM signature_circle_referrals r
    JOIN master_patients mp ON r.referrer_id = mp.id
    WHERE r.referred_id = p_patient_id
    AND r.status = 'completed'
    LIMIT 1;
    
    IF NOT FOUND THEN
        RETURN QUERY SELECT 
            false::BOOLEAN, 
            0.00::DECIMAL, 
            NULL::TEXT;
        RETURN;
    END IF;
    
    -- Calculate 10% commission
    v_commission_amount := p_purchase_amount * 0.10;
    
    -- Record the commission transaction
    INSERT INTO signature_circle_commissions (
        referral_id,
        purchase_amount,
        commission_amount,
        purchase_description,
        location
    ) VALUES (
        v_referral.id,
        p_purchase_amount,
        v_commission_amount,
        p_description,
        p_location
    ) RETURNING id INTO v_commission_id;
    
    -- Get referrer's gift card
    SELECT gc.id INTO v_referrer_card_id
    FROM gift_cards gc
    JOIN patient_gift_cards pgc ON gc.id = pgc.card_id
    WHERE pgc.patient_id = v_referral.referrer_id
    AND gc.card_type = 'signature_circle'
    AND pgc.is_primary = true
    LIMIT 1;
    
    IF v_referrer_card_id IS NOT NULL THEN
        -- Add commission to referrer's gift card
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
            'commission',
            v_commission_amount,
            balance,
            balance + v_commission_amount,
            'Commission: 10% of $' || p_purchase_amount || ' purchase by referral',
            'System'
        FROM gift_cards
        WHERE id = v_referrer_card_id
        RETURNING id INTO v_trans_id;
        
        -- Update card balance
        UPDATE gift_cards
        SET balance = balance + v_commission_amount
        WHERE id = v_referrer_card_id;
        
        -- Update commission record
        UPDATE signature_circle_commissions
        SET processed = true,
            processed_date = NOW(),
            gift_card_transaction_id = v_trans_id
        WHERE id = v_commission_id;
    END IF;
    
    -- Update referral statistics
    UPDATE signature_circle_referrals
    SET lifetime_purchases = lifetime_purchases + p_purchase_amount,
        lifetime_commission_earned = lifetime_commission_earned + v_commission_amount,
        last_purchase_date = NOW(),
        total_transactions = total_transactions + 1
    WHERE id = v_referral.id;
    
    -- Update referrer's total earned
    UPDATE master_patients
    SET signature_circle_total_earned = signature_circle_total_earned + v_commission_amount
    WHERE id = v_referral.referrer_id;
    
    RETURN QUERY SELECT 
        true::BOOLEAN, 
        v_commission_amount, 
        v_referral.referrer_name::TEXT;
END;
$$ LANGUAGE plpgsql;

-- Updated checkout function with commission processing
CREATE OR REPLACE FUNCTION process_signature_circle_checkout_with_commission(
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
    commission_info JSONB,
    cards_used JSONB
) AS $$
DECLARE
    v_is_member BOOLEAN;
    v_discount_amount DECIMAL;
    v_final_amount DECIMAL;
    v_checkout_result RECORD;
    v_commission_result RECORD;
    v_services_desc TEXT;
BEGIN
    -- Check if patient is active Signature Circle member
    SELECT EXISTS(
        SELECT 1 FROM master_patients 
        WHERE id = p_patient_id 
        AND signature_circle_status = 'active'
    ) INTO v_is_member;
    
    IF NOT v_is_member THEN
        RETURN QUERY SELECT 
            false::BOOLEAN, 
            'Not a Signature Circle member'::TEXT,
            0.00::DECIMAL,
            p_original_amount::DECIMAL,
            0.00::DECIMAL,
            p_original_amount::DECIMAL,
            NULL::JSONB,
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
    
    -- Process commission for referrer (if any)
    v_services_desc := array_to_string(p_services, ', ');
    
    SELECT * INTO v_commission_result
    FROM process_signature_circle_commission(
        p_patient_id,
        p_original_amount, -- Commission on full amount before discount
        v_services_desc,
        p_location
    );
    
    -- Return results with discount and commission info
    RETURN QUERY SELECT 
        v_checkout_result.success,
        'Signature Circle 10% discount applied. ' || 
        v_checkout_result.message ||
        CASE 
            WHEN v_commission_result.commission_applied THEN
                ' Commission of $' || v_commission_result.commission_amount::TEXT || 
                ' credited to ' || v_commission_result.referrer_name
            ELSE ''
        END,
        v_discount_amount,
        v_final_amount,
        v_checkout_result.amount_paid,
        v_checkout_result.remaining_to_pay,
        CASE 
            WHEN v_commission_result.commission_applied THEN
                jsonb_build_object(
                    'applied', true,
                    'amount', v_commission_result.commission_amount,
                    'referrer', v_commission_result.referrer_name
                )
            ELSE 
                jsonb_build_object('applied', false)
        END,
        v_checkout_result.cards_used;
END;
$$ LANGUAGE plpgsql;

-- View for commission reporting
CREATE OR REPLACE VIEW signature_circle_commission_report AS
SELECT 
    c.id,
    c.transaction_date,
    c.purchase_amount,
    c.commission_amount,
    c.purchase_description,
    c.location,
    c.processed,
    referred.first_name || ' ' || referred.last_name as customer_name,
    referred.email as customer_email,
    referrer.first_name || ' ' || referrer.last_name as referrer_name,
    referrer.email as referrer_email,
    referrer.signature_circle_id as referrer_code
FROM signature_circle_commissions c
JOIN signature_circle_referrals r ON c.referral_id = r.id
JOIN master_patients referred ON r.referred_id = referred.id
JOIN master_patients referrer ON r.referrer_id = referrer.id
ORDER BY c.transaction_date DESC;

-- Grant permissions
GRANT SELECT ON signature_circle_commission_report TO authenticated;
GRANT EXECUTE ON FUNCTION process_signature_circle_commission TO authenticated;
GRANT EXECUTE ON FUNCTION process_signature_circle_checkout_with_commission TO authenticated;

-- Sample usage:
/*
-- When someone makes a purchase, call this to process both discount and commission:
SELECT * FROM process_signature_circle_checkout_with_commission(
    'patient-uuid-here'::UUID,
    100.00, -- original amount
    'Birmingham',
    'John Doe',
    ARRAY['Adjustment', 'Massage']
);

-- This will:
-- 1. Apply 10% discount (customer pays $90)
-- 2. If they were referred, give referrer 10% commission ($10)
-- 3. Process payment from their gift card
*/