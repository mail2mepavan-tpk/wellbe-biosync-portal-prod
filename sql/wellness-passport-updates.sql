-- Be Well Wellness Passport System Updates
-- Adds 10% discount, auto-reload, and referral tracking

-- 1. Update gift_cards table to support Wellness Passport features
ALTER TABLE gift_cards
ADD COLUMN IF NOT EXISTS is_wellness_passport BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS auto_reload_enabled BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS auto_reload_amount DECIMAL(10,2) DEFAULT 25.00,
ADD COLUMN IF NOT EXISTS auto_reload_threshold DECIMAL(10,2) DEFAULT 25.00,
ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT,
ADD COLUMN IF NOT EXISTS stripe_payment_method_id TEXT,
ADD COLUMN IF NOT EXISTS referral_code TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS referred_by_card_id UUID REFERENCES gift_cards(id),
ADD COLUMN IF NOT EXISTS terms_agreed_at TIMESTAMP,
ADD COLUMN IF NOT EXISTS terms_version TEXT DEFAULT '1.0';

-- Create index for referral lookups
CREATE INDEX IF NOT EXISTS idx_gift_cards_referral_code ON gift_cards(referral_code);
CREATE INDEX IF NOT EXISTS idx_gift_cards_referred_by ON gift_cards(referred_by_card_id);

-- 2. Create referral tracking table
CREATE TABLE IF NOT EXISTS wellness_passport_referrals (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    referrer_card_id UUID NOT NULL REFERENCES gift_cards(id),
    referred_card_id UUID NOT NULL REFERENCES gift_cards(id),
    referral_date TIMESTAMP DEFAULT NOW(),
    referrer_credit_amount DECIMAL(10,2) DEFAULT 10.00,
    referred_credit_amount DECIMAL(10,2) DEFAULT 10.00,
    referrer_credit_applied BOOLEAN DEFAULT false,
    referred_credit_applied BOOLEAN DEFAULT false,
    credit_expiration_date TIMESTAMP DEFAULT (NOW() + INTERVAL '2 years'),
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'expired', 'cancelled')),
    notes TEXT,
    UNIQUE(referrer_card_id, referred_card_id)
);

-- 3. Create auto-reload history table
CREATE TABLE IF NOT EXISTS wellness_passport_auto_reloads (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    card_id UUID NOT NULL REFERENCES gift_cards(id),
    reload_date TIMESTAMP DEFAULT NOW(),
    balance_before DECIMAL(10,2) NOT NULL,
    reload_amount DECIMAL(10,2) NOT NULL,
    balance_after DECIMAL(10,2) NOT NULL,
    stripe_payment_intent_id TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
    failure_reason TEXT,
    notification_sent BOOLEAN DEFAULT false
);

-- 4. Create discount tracking in transactions
ALTER TABLE gift_card_transactions
ADD COLUMN IF NOT EXISTS subtotal_before_discount DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS discount_amount DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS discount_percentage DECIMAL(5,2);

-- 5. Function to generate unique referral code
CREATE OR REPLACE FUNCTION generate_referral_code()
RETURNS TEXT AS $$
DECLARE
    new_code TEXT;
    exists_count INT;
BEGIN
    LOOP
        -- Generate code like BWR-ABC123 (Be Well Referral)
        new_code := 'BWR-' || upper(substring(md5(random()::text) from 1 for 6));
        
        -- Check if exists
        SELECT COUNT(*) INTO exists_count
        FROM gift_cards
        WHERE referral_code = new_code;
        
        EXIT WHEN exists_count = 0;
    END LOOP;
    
    RETURN new_code;
END;
$$ LANGUAGE plpgsql;

-- 6. Function to process referral bonus
CREATE OR REPLACE FUNCTION process_referral_bonus(
    p_referrer_code TEXT,
    p_new_card_id UUID
)
RETURNS TABLE (
    success BOOLEAN,
    message TEXT,
    referrer_credit DECIMAL,
    referred_credit DECIMAL
) AS $$
DECLARE
    v_referrer_card_id UUID;
    v_referral_id UUID;
BEGIN
    -- Find referrer card
    SELECT id INTO v_referrer_card_id
    FROM gift_cards
    WHERE referral_code = p_referrer_code
    AND status = 'active';
    
    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'Invalid referral code', 0::DECIMAL, 0::DECIMAL;
        RETURN;
    END IF;
    
    -- Check if self-referral
    IF v_referrer_card_id = p_new_card_id THEN
        RETURN QUERY SELECT false, 'Cannot refer yourself', 0::DECIMAL, 0::DECIMAL;
        RETURN;
    END IF;
    
    -- Create referral record
    INSERT INTO wellness_passport_referrals (
        referrer_card_id,
        referred_card_id
    ) VALUES (
        v_referrer_card_id,
        p_new_card_id
    ) RETURNING id INTO v_referral_id;
    
    -- Apply credits immediately
    -- Credit referrer
    UPDATE gift_cards
    SET balance = balance + 10.00
    WHERE id = v_referrer_card_id;
    
    INSERT INTO gift_card_transactions (
        card_id,
        transaction_type,
        amount,
        balance_before,
        balance_after,
        description
    ) VALUES (
        v_referrer_card_id,
        'referral_bonus',
        10.00,
        (SELECT balance - 10.00 FROM gift_cards WHERE id = v_referrer_card_id),
        (SELECT balance FROM gift_cards WHERE id = v_referrer_card_id),
        'Ambassador referral bonus'
    );
    
    -- Credit new member
    UPDATE gift_cards
    SET balance = balance + 10.00,
        referred_by_card_id = v_referrer_card_id
    WHERE id = p_new_card_id;
    
    INSERT INTO gift_card_transactions (
        card_id,
        transaction_type,
        amount,
        balance_before,
        balance_after,
        description
    ) VALUES (
        p_new_card_id,
        'referral_bonus',
        10.00,
        (SELECT balance - 10.00 FROM gift_cards WHERE id = p_new_card_id),
        (SELECT balance FROM gift_cards WHERE id = p_new_card_id),
        'Welcome bonus from ambassador'
    );
    
    -- Mark as applied
    UPDATE wellness_passport_referrals
    SET referrer_credit_applied = true,
        referred_credit_applied = true,
        status = 'completed'
    WHERE id = v_referral_id;
    
    RETURN QUERY SELECT true, 'Referral bonus applied successfully', 10.00::DECIMAL, 10.00::DECIMAL;
END;
$$ LANGUAGE plpgsql;

-- 7. Function to calculate discounted price
CREATE OR REPLACE FUNCTION calculate_passport_discount(
    p_subtotal DECIMAL
)
RETURNS TABLE (
    subtotal DECIMAL,
    discount_amount DECIMAL,
    discount_percentage DECIMAL,
    total DECIMAL
) AS $$
BEGIN
    RETURN QUERY SELECT
        p_subtotal,
        p_subtotal * 0.10,
        10::DECIMAL,
        p_subtotal * 0.90;
END;
$$ LANGUAGE plpgsql;

-- 8. Function to process auto-reload
CREATE OR REPLACE FUNCTION process_auto_reload(
    p_card_id UUID
)
RETURNS TABLE (
    success BOOLEAN,
    message TEXT,
    reload_amount DECIMAL
) AS $$
DECLARE
    v_card RECORD;
    v_new_balance DECIMAL;
BEGIN
    -- Get card details
    SELECT * INTO v_card
    FROM gift_cards
    WHERE id = p_card_id
    AND status = 'active'
    AND auto_reload_enabled = true;
    
    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'Card not found or auto-reload not enabled', 0::DECIMAL;
        RETURN;
    END IF;
    
    -- Check if reload needed
    IF v_card.balance >= v_card.auto_reload_threshold THEN
        RETURN QUERY SELECT false, 'Balance above threshold, no reload needed', 0::DECIMAL;
        RETURN;
    END IF;
    
    -- Check Stripe customer
    IF v_card.stripe_customer_id IS NULL OR v_card.stripe_payment_method_id IS NULL THEN
        RETURN QUERY SELECT false, 'No payment method on file', 0::DECIMAL;
        RETURN;
    END IF;
    
    -- Record reload attempt
    INSERT INTO wellness_passport_auto_reloads (
        card_id,
        balance_before,
        reload_amount,
        balance_after,
        status
    ) VALUES (
        p_card_id,
        v_card.balance,
        v_card.auto_reload_amount,
        v_card.balance + v_card.auto_reload_amount,
        'pending'
    );
    
    -- Note: Actual Stripe charging would happen in the application layer
    -- This function just prepares the reload
    
    RETURN QUERY SELECT true, 'Auto-reload initiated', v_card.auto_reload_amount;
END;
$$ LANGUAGE plpgsql;

-- 9. Enhanced redemption function with discount
CREATE OR REPLACE FUNCTION redeem_wellness_passport(
    p_card_number TEXT,
    p_pin TEXT,
    p_subtotal DECIMAL,
    p_location TEXT,
    p_staff_member TEXT,
    p_description TEXT DEFAULT NULL,
    p_services TEXT[] DEFAULT NULL,
    p_practitioners TEXT[] DEFAULT NULL
)
RETURNS TABLE (
    success BOOLEAN,
    message TEXT,
    subtotal DECIMAL,
    discount_amount DECIMAL,
    total_charged DECIMAL,
    new_balance DECIMAL,
    transaction_id UUID
) AS $$
DECLARE
    v_card RECORD;
    v_discount DECIMAL;
    v_total DECIMAL;
    v_transaction_id UUID;
BEGIN
    -- Verify card
    SELECT * INTO v_card
    FROM gift_cards
    WHERE card_number = p_card_number
    AND pin_hash = crypt(p_pin, pin_hash)
    AND status = 'active';
    
    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'Invalid card or PIN', 0::DECIMAL, 0::DECIMAL, 0::DECIMAL, 0::DECIMAL, NULL::UUID;
        RETURN;
    END IF;
    
    -- Calculate discount (10% for Wellness Passport)
    IF v_card.is_wellness_passport THEN
        v_discount := p_subtotal * 0.10;
        v_total := p_subtotal - v_discount;
    ELSE
        v_discount := 0;
        v_total := p_subtotal;
    END IF;
    
    -- Check sufficient balance
    IF v_card.balance < v_total THEN
        RETURN QUERY SELECT false, 'Insufficient balance', p_subtotal, v_discount, v_total, v_card.balance, NULL::UUID;
        RETURN;
    END IF;
    
    -- Process transaction
    INSERT INTO gift_card_transactions (
        card_id,
        transaction_type,
        amount,
        balance_before,
        balance_after,
        subtotal_before_discount,
        discount_amount,
        discount_percentage,
        description,
        location,
        staff_member,
        services_purchased,
        practitioners
    ) VALUES (
        v_card.id,
        'redemption',
        -v_total,
        v_card.balance,
        v_card.balance - v_total,
        p_subtotal,
        v_discount,
        CASE WHEN v_discount > 0 THEN 10 ELSE 0 END,
        COALESCE(p_description, 'Wellness Passport payment'),
        p_location,
        p_staff_member,
        p_services,
        p_practitioners
    ) RETURNING id INTO v_transaction_id;
    
    -- Update balance
    UPDATE gift_cards
    SET balance = balance - v_total,
        last_used_at = NOW(),
        status = CASE WHEN balance - v_total = 0 THEN 'depleted' ELSE 'active' END
    WHERE id = v_card.id;
    
    -- Check if auto-reload needed
    IF v_card.auto_reload_enabled AND (v_card.balance - v_total) < v_card.auto_reload_threshold THEN
        -- Trigger auto-reload (handled asynchronously)
        PERFORM process_auto_reload(v_card.id);
    END IF;
    
    RETURN QUERY SELECT 
        true, 
        'Payment successful',
        p_subtotal,
        v_discount,
        v_total,
        v_card.balance - v_total,
        v_transaction_id;
END;
$$ LANGUAGE plpgsql;

-- 10. Add referral code to new cards
CREATE OR REPLACE TRIGGER add_referral_code_to_new_cards
AFTER INSERT ON gift_cards
FOR EACH ROW
WHEN (NEW.referral_code IS NULL)
EXECUTE FUNCTION set_referral_code();

CREATE OR REPLACE FUNCTION set_referral_code()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE gift_cards
    SET referral_code = generate_referral_code()
    WHERE id = NEW.id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 11. View for referral analytics
CREATE OR REPLACE VIEW wellness_passport_referral_analytics AS
SELECT
    gc.id as card_id,
    gc.card_number,
    gc.customer_name,
    gc.referral_code,
    COUNT(DISTINCT r.referred_card_id) as total_referrals,
    COUNT(DISTINCT CASE WHEN r.status = 'completed' THEN r.referred_card_id END) as completed_referrals,
    SUM(CASE WHEN r.referrer_credit_applied THEN r.referrer_credit_amount ELSE 0 END) as total_credits_earned,
    MAX(r.referral_date) as last_referral_date
FROM gift_cards gc
LEFT JOIN wellness_passport_referrals r ON gc.id = r.referrer_card_id
WHERE gc.is_wellness_passport = true
GROUP BY gc.id, gc.card_number, gc.customer_name, gc.referral_code;

-- 12. RLS Policies
ALTER TABLE wellness_passport_referrals ENABLE ROW LEVEL SECURITY;
ALTER TABLE wellness_passport_auto_reloads ENABLE ROW LEVEL SECURITY;

-- Staff can view all referrals
CREATE POLICY "Staff can view referrals" ON wellness_passport_referrals
    FOR SELECT TO authenticated
    USING (true);

-- Staff can view all auto-reloads
CREATE POLICY "Staff can view auto-reloads" ON wellness_passport_auto_reloads
    FOR SELECT TO authenticated
    USING (true);