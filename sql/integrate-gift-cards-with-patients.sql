-- Gift Card Integration with Master Patient Database
-- This links gift cards to patient records for unified checkout and tracking

-- First, add gift card fields to master_patients table
ALTER TABLE master_patients
ADD COLUMN IF NOT EXISTS primary_gift_card_id UUID REFERENCES gift_cards(id),
ADD COLUMN IF NOT EXISTS gift_card_total_balance DECIMAL(10,2) DEFAULT 0.00,
ADD COLUMN IF NOT EXISTS gift_card_last_used TIMESTAMP;

-- Create linking table for patients with multiple gift cards
CREATE TABLE IF NOT EXISTS patient_gift_cards (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID NOT NULL REFERENCES master_patients(id) ON DELETE CASCADE,
    card_id UUID NOT NULL REFERENCES gift_cards(id) ON DELETE CASCADE,
    linked_date TIMESTAMP DEFAULT NOW(),
    linked_by TEXT NOT NULL,
    is_primary BOOLEAN DEFAULT false,
    relationship TEXT DEFAULT 'owner', -- owner, recipient, purchaser
    notes TEXT,
    UNIQUE(patient_id, card_id)
);

-- Create index for fast lookups
CREATE INDEX idx_patient_gift_cards_patient ON patient_gift_cards(patient_id);
CREATE INDEX idx_patient_gift_cards_card ON patient_gift_cards(card_id);

-- Function to link gift card to patient
CREATE OR REPLACE FUNCTION link_gift_card_to_patient(
    p_patient_id UUID,
    p_card_number TEXT,
    p_linked_by TEXT,
    p_make_primary BOOLEAN DEFAULT false
)
RETURNS TABLE (
    success BOOLEAN,
    message TEXT,
    card_id UUID
) AS $$
DECLARE
    v_card_id UUID;
    v_existing_count INT;
BEGIN
    -- Find the gift card
    SELECT id INTO v_card_id
    FROM gift_cards
    WHERE card_number = p_card_number
    AND status = 'active';
    
    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'Gift card not found or inactive', NULL::UUID;
        RETURN;
    END IF;
    
    -- Check if already linked
    SELECT COUNT(*) INTO v_existing_count
    FROM patient_gift_cards
    WHERE patient_id = p_patient_id AND card_id = v_card_id;
    
    IF v_existing_count > 0 THEN
        RETURN QUERY SELECT false, 'Gift card already linked to this patient', v_card_id;
        RETURN;
    END IF;
    
    -- Link the card
    INSERT INTO patient_gift_cards (patient_id, card_id, linked_by, is_primary)
    VALUES (p_patient_id, v_card_id, p_linked_by, p_make_primary);
    
    -- Update gift card with customer info
    UPDATE gift_cards
    SET customer_email = (SELECT email FROM master_patients WHERE id = p_patient_id),
        customer_name = (SELECT first_name || ' ' || last_name FROM master_patients WHERE id = p_patient_id)
    WHERE id = v_card_id;
    
    -- If primary, update master_patients
    IF p_make_primary THEN
        UPDATE master_patients
        SET primary_gift_card_id = v_card_id
        WHERE id = p_patient_id;
        
        -- Set all other cards as non-primary
        UPDATE patient_gift_cards
        SET is_primary = false
        WHERE patient_id = p_patient_id
        AND card_id != v_card_id;
    END IF;
    
    -- Update total balance
    PERFORM update_patient_gift_card_balance(p_patient_id);
    
    RETURN QUERY SELECT true, 'Gift card linked successfully', v_card_id;
END;
$$ LANGUAGE plpgsql;

-- Function to update patient's total gift card balance
CREATE OR REPLACE FUNCTION update_patient_gift_card_balance(p_patient_id UUID)
RETURNS VOID AS $$
DECLARE
    v_total_balance DECIMAL;
BEGIN
    -- Calculate total balance from all linked cards
    SELECT COALESCE(SUM(gc.balance), 0)
    INTO v_total_balance
    FROM patient_gift_cards pgc
    JOIN gift_cards gc ON pgc.card_id = gc.id
    WHERE pgc.patient_id = p_patient_id
    AND gc.status = 'active';
    
    -- Update master_patients
    UPDATE master_patients
    SET gift_card_total_balance = v_total_balance
    WHERE id = p_patient_id;
END;
$$ LANGUAGE plpgsql;

-- View for patient gift card summary
CREATE OR REPLACE VIEW patient_gift_card_summary AS
SELECT 
    mp.id as patient_id,
    mp.first_name,
    mp.last_name,
    mp.email,
    mp.phone,
    mp.gift_card_total_balance,
    COUNT(DISTINCT pgc.card_id) as card_count,
    MAX(gc.last_used_at) as last_used,
    COALESCE(SUM(
        CASE 
            WHEN gc.status = 'active' THEN gc.original_value 
            ELSE 0 
        END
    ), 0) as total_purchased,
    COALESCE(SUM(
        CASE 
            WHEN gc.status = 'active' THEN gc.original_value - gc.balance
            ELSE gc.original_value
        END
    ), 0) as total_spent
FROM master_patients mp
LEFT JOIN patient_gift_cards pgc ON mp.id = pgc.patient_id
LEFT JOIN gift_cards gc ON pgc.card_id = gc.id
GROUP BY mp.id, mp.first_name, mp.last_name, mp.email, mp.phone, mp.gift_card_total_balance;

-- Function to process payment with gift card at checkout
CREATE OR REPLACE FUNCTION process_gift_card_checkout(
    p_patient_id UUID,
    p_amount DECIMAL,
    p_location TEXT,
    p_staff_member TEXT,
    p_services TEXT[],
    p_practitioners TEXT[] DEFAULT NULL,
    p_use_primary_card BOOLEAN DEFAULT true
)
RETURNS TABLE (
    success BOOLEAN,
    message TEXT,
    amount_paid DECIMAL,
    remaining_to_pay DECIMAL,
    cards_used JSONB
) AS $$
DECLARE
    v_remaining_amount DECIMAL;
    v_cards_used JSONB;
    v_card RECORD;
    v_deduct_amount DECIMAL;
    v_transaction_id UUID;
BEGIN
    v_remaining_amount := p_amount;
    v_cards_used := '[]'::JSONB;
    
    -- Get patient's gift cards ordered by primary first, then balance
    FOR v_card IN 
        SELECT gc.*, pgc.is_primary
        FROM gift_cards gc
        JOIN patient_gift_cards pgc ON gc.id = pgc.card_id
        WHERE pgc.patient_id = p_patient_id
        AND gc.status = 'active'
        AND gc.balance > 0
        ORDER BY 
            CASE WHEN p_use_primary_card THEN pgc.is_primary END DESC NULLS LAST,
            gc.balance DESC
    LOOP
        -- Calculate how much to deduct from this card
        v_deduct_amount := LEAST(v_card.balance, v_remaining_amount);
        
        -- Process the redemption
        INSERT INTO gift_card_transactions (
            card_id, 
            transaction_type, 
            amount, 
            balance_before, 
            balance_after,
            description, 
            location, 
            staff_member, 
            services_purchased, 
            practitioners
        ) VALUES (
            v_card.id, 
            'redemption', 
            -v_deduct_amount, 
            v_card.balance, 
            v_card.balance - v_deduct_amount,
            'Patient checkout payment',
            p_location, 
            p_staff_member, 
            p_services, 
            p_practitioners
        ) RETURNING id INTO v_transaction_id;
        
        -- Update card balance
        UPDATE gift_cards 
        SET balance = balance - v_deduct_amount,
            last_used_at = NOW(),
            status = CASE WHEN balance - v_deduct_amount = 0 THEN 'depleted' ELSE 'active' END
        WHERE id = v_card.id;
        
        -- Track cards used
        v_cards_used := v_cards_used || jsonb_build_object(
            'card_number', v_card.card_number,
            'amount_used', v_deduct_amount,
            'transaction_id', v_transaction_id
        );
        
        -- Update remaining amount
        v_remaining_amount := v_remaining_amount - v_deduct_amount;
        
        -- If fully paid, exit loop
        IF v_remaining_amount <= 0 THEN
            EXIT;
        END IF;
    END LOOP;
    
    -- Update patient's last gift card use
    UPDATE master_patients
    SET gift_card_last_used = NOW()
    WHERE id = p_patient_id;
    
    -- Update patient's total balance
    PERFORM update_patient_gift_card_balance(p_patient_id);
    
    -- Return results
    RETURN QUERY SELECT 
        true,
        CASE 
            WHEN v_remaining_amount <= 0 THEN 'Payment complete'
            ELSE 'Partial payment - balance due: $' || v_remaining_amount::TEXT
        END,
        p_amount - v_remaining_amount,
        v_remaining_amount,
        v_cards_used;
END;
$$ LANGUAGE plpgsql;

-- Function to check patient's gift card balance at check-in
CREATE OR REPLACE FUNCTION get_patient_gift_cards(p_patient_id UUID)
RETURNS TABLE (
    card_id UUID,
    card_number TEXT,
    balance DECIMAL,
    is_primary BOOLEAN,
    status TEXT,
    expires_at TIMESTAMP
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        gc.id,
        gc.card_number,
        gc.balance,
        pgc.is_primary,
        gc.status,
        gc.expires_at
    FROM gift_cards gc
    JOIN patient_gift_cards pgc ON gc.id = pgc.card_id
    WHERE pgc.patient_id = p_patient_id
    ORDER BY pgc.is_primary DESC, gc.balance DESC;
END;
$$ LANGUAGE plpgsql;

-- Add RLS policies for patient access
CREATE POLICY "Patients can view own gift cards" ON patient_gift_cards
    FOR SELECT TO authenticated
    USING (
        patient_id IN (
            SELECT id FROM master_patients 
            WHERE email = current_setting('request.jwt.claims')::json->>'email'
        )
    );

-- Trigger to update patient balance when gift card changes
CREATE OR REPLACE FUNCTION trigger_update_patient_balance()
RETURNS TRIGGER AS $$
BEGIN
    -- If it's a transaction, update the linked patient's balance
    IF TG_TABLE_NAME = 'gift_card_transactions' THEN
        UPDATE master_patients mp
        SET gift_card_total_balance = (
            SELECT COALESCE(SUM(gc.balance), 0)
            FROM patient_gift_cards pgc
            JOIN gift_cards gc ON pgc.card_id = gc.id
            WHERE pgc.patient_id = mp.id
            AND gc.status = 'active'
        )
        WHERE mp.id IN (
            SELECT patient_id 
            FROM patient_gift_cards 
            WHERE card_id = NEW.card_id
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
CREATE TRIGGER update_patient_balance_on_transaction
AFTER INSERT OR UPDATE ON gift_card_transactions
FOR EACH ROW
EXECUTE FUNCTION trigger_update_patient_balance();

-- Sample integration query to show patient with gift cards
/*
SELECT 
    mp.id,
    mp.first_name || ' ' || mp.last_name as patient_name,
    mp.phone,
    mp.gift_card_total_balance,
    array_agg(
        jsonb_build_object(
            'card_number', gc.card_number,
            'balance', gc.balance,
            'is_primary', pgc.is_primary
        )
    ) as gift_cards
FROM master_patients mp
LEFT JOIN patient_gift_cards pgc ON mp.id = pgc.patient_id
LEFT JOIN gift_cards gc ON pgc.card_id = gc.id
WHERE mp.gift_card_total_balance > 0
GROUP BY mp.id, mp.first_name, mp.last_name, mp.phone, mp.gift_card_total_balance;
*/