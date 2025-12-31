-- Be Well Gift Card System Database Schema
-- This creates a proprietary gift card system that can work with both QR codes and future NFC

-- Gift cards main table
CREATE TABLE IF NOT EXISTS gift_cards (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    card_number TEXT UNIQUE NOT NULL, -- Format: BWG-XXXX-XXXX-XXXX
    pin TEXT NOT NULL, -- 4-digit PIN for security
    balance DECIMAL(10,2) DEFAULT 0.00,
    original_value DECIMAL(10,2) NOT NULL,
    status TEXT DEFAULT 'active', -- active, suspended, depleted, expired
    created_at TIMESTAMP DEFAULT NOW(),
    activated_at TIMESTAMP,
    expires_at TIMESTAMP DEFAULT (NOW() + INTERVAL '2 years'),
    last_used_at TIMESTAMP,
    
    -- Customer information
    customer_email TEXT,
    customer_phone TEXT,
    customer_name TEXT,
    
    -- Purchase information
    purchased_by_email TEXT,
    purchased_by_name TEXT,
    purchase_location TEXT,
    is_gift BOOLEAN DEFAULT false,
    gift_message TEXT,
    
    -- Metadata
    notes TEXT,
    created_by TEXT,
    qr_code_data TEXT, -- Stores QR code URL
    nfc_enabled BOOLEAN DEFAULT false, -- Ready for future NFC
    wallet_pass_url TEXT -- Apple/Google Wallet pass URL
);

-- Create index for fast lookups
CREATE INDEX idx_gift_cards_number ON gift_cards(card_number);
CREATE INDEX idx_gift_cards_email ON gift_cards(customer_email);
CREATE INDEX idx_gift_cards_status ON gift_cards(status);

-- Transactions table for all gift card activity
CREATE TABLE IF NOT EXISTS gift_card_transactions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    card_id UUID NOT NULL REFERENCES gift_cards(id),
    transaction_type TEXT NOT NULL, -- purchase, reload, redemption, refund, adjustment, transfer
    amount DECIMAL(10,2) NOT NULL, -- Positive for loads, negative for redemptions
    balance_before DECIMAL(10,2) NOT NULL,
    balance_after DECIMAL(10,2) NOT NULL,
    
    -- Transaction details
    description TEXT,
    location TEXT NOT NULL,
    staff_member TEXT NOT NULL,
    pos_device TEXT, -- 'web', 'tablet', 'phone', 'nfc_terminal'
    
    -- Payment information
    payment_method TEXT, -- 'stripe', 'cash', 'gift_card', 'comp'
    stripe_payment_id TEXT,
    stripe_charge_id TEXT,
    
    -- Service information (when redeemed)
    services_purchased TEXT[], -- Array of services
    practitioners TEXT[], -- Array of practitioners
    
    created_at TIMESTAMP DEFAULT NOW(),
    voided BOOLEAN DEFAULT false,
    voided_at TIMESTAMP,
    voided_by TEXT,
    void_reason TEXT
);

-- Create indexes for reporting
CREATE INDEX idx_transactions_card_id ON gift_card_transactions(card_id);
CREATE INDEX idx_transactions_date ON gift_card_transactions(created_at);
CREATE INDEX idx_transactions_location ON gift_card_transactions(location);

-- Reload methods for customer convenience
CREATE TABLE IF NOT EXISTS gift_card_reload_methods (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    card_id UUID NOT NULL REFERENCES gift_cards(id),
    stripe_payment_method_id TEXT NOT NULL,
    card_last4 TEXT NOT NULL,
    card_brand TEXT NOT NULL,
    is_default BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(card_id, stripe_payment_method_id)
);

-- Gift card batches for bulk creation
CREATE TABLE IF NOT EXISTS gift_card_batches (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    batch_name TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    value_per_card DECIMAL(10,2) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    created_by TEXT NOT NULL,
    purpose TEXT, -- 'sale', 'promotion', 'employee_gift'
    notes TEXT
);

-- Security and audit log
CREATE TABLE IF NOT EXISTS gift_card_audit_log (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    card_id UUID REFERENCES gift_cards(id),
    action TEXT NOT NULL, -- 'created', 'activated', 'suspended', 'pin_changed', 'balance_adjusted'
    performed_by TEXT NOT NULL,
    old_value JSONB,
    new_value JSONB,
    ip_address TEXT,
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Row Level Security
ALTER TABLE gift_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE gift_card_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE gift_card_reload_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE gift_card_audit_log ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Staff can see all gift cards
CREATE POLICY "Staff can view all gift cards" ON gift_cards
    FOR SELECT TO authenticated
    USING (true);

-- Customers can only see their own gift cards
CREATE POLICY "Customers can view own gift cards" ON gift_cards
    FOR SELECT TO anon
    USING (customer_email = current_setting('request.jwt.claims')::json->>'email');

-- Only staff can create/update gift cards
CREATE POLICY "Staff can manage gift cards" ON gift_cards
    FOR ALL TO authenticated
    USING (true);

-- Function to generate unique card number
CREATE OR REPLACE FUNCTION generate_gift_card_number()
RETURNS TEXT AS $$
DECLARE
    new_number TEXT;
    exists_count INT;
BEGIN
    LOOP
        -- Generate format: BWG-XXXX-XXXX-XXXX (16 digits total)
        new_number := 'BWG-' || 
            LPAD(FLOOR(RANDOM() * 10000)::TEXT, 4, '0') || '-' ||
            LPAD(FLOOR(RANDOM() * 10000)::TEXT, 4, '0') || '-' ||
            LPAD(FLOOR(RANDOM() * 10000)::TEXT, 4, '0');
        
        -- Check if it exists
        SELECT COUNT(*) INTO exists_count 
        FROM gift_cards 
        WHERE card_number = new_number;
        
        -- If unique, return it
        IF exists_count = 0 THEN
            RETURN new_number;
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Function to generate secure PIN
CREATE OR REPLACE FUNCTION generate_pin()
RETURNS TEXT AS $$
BEGIN
    RETURN LPAD(FLOOR(RANDOM() * 10000)::TEXT, 4, '0');
END;
$$ LANGUAGE plpgsql;

-- Function to check gift card balance
CREATE OR REPLACE FUNCTION check_gift_card_balance(
    p_card_number TEXT,
    p_pin TEXT
)
RETURNS TABLE (
    success BOOLEAN,
    message TEXT,
    balance DECIMAL,
    status TEXT
) AS $$
DECLARE
    v_card gift_cards;
BEGIN
    -- Find the card
    SELECT * INTO v_card
    FROM gift_cards
    WHERE card_number = p_card_number;
    
    -- Check if card exists
    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'Card not found', 0::DECIMAL, ''::TEXT;
        RETURN;
    END IF;
    
    -- Check PIN
    IF v_card.pin != p_pin THEN
        RETURN QUERY SELECT false, 'Invalid PIN', 0::DECIMAL, ''::TEXT;
        RETURN;
    END IF;
    
    -- Check status
    IF v_card.status != 'active' THEN
        RETURN QUERY SELECT false, 'Card is ' || v_card.status, v_card.balance, v_card.status;
        RETURN;
    END IF;
    
    -- Check expiration
    IF v_card.expires_at < NOW() THEN
        -- Update status
        UPDATE gift_cards SET status = 'expired' WHERE id = v_card.id;
        RETURN QUERY SELECT false, 'Card has expired', v_card.balance, 'expired'::TEXT;
        RETURN;
    END IF;
    
    -- Success
    RETURN QUERY SELECT true, 'Success', v_card.balance, v_card.status;
END;
$$ LANGUAGE plpgsql;

-- Function to redeem gift card
CREATE OR REPLACE FUNCTION redeem_gift_card(
    p_card_number TEXT,
    p_pin TEXT,
    p_amount DECIMAL,
    p_location TEXT,
    p_staff_member TEXT,
    p_description TEXT DEFAULT NULL,
    p_services TEXT[] DEFAULT NULL,
    p_practitioners TEXT[] DEFAULT NULL
)
RETURNS TABLE (
    success BOOLEAN,
    message TEXT,
    new_balance DECIMAL,
    transaction_id UUID
) AS $$
DECLARE
    v_card gift_cards;
    v_new_balance DECIMAL;
    v_transaction_id UUID;
BEGIN
    -- Check balance first
    SELECT * INTO v_card
    FROM gift_cards
    WHERE card_number = p_card_number
    AND pin = p_pin
    AND status = 'active'
    FOR UPDATE; -- Lock the row
    
    IF NOT FOUND THEN
        RETURN QUERY SELECT false, 'Invalid card or PIN', 0::DECIMAL, NULL::UUID;
        RETURN;
    END IF;
    
    -- Check sufficient balance
    IF v_card.balance < p_amount THEN
        RETURN QUERY SELECT false, 'Insufficient balance', v_card.balance, NULL::UUID;
        RETURN;
    END IF;
    
    -- Calculate new balance
    v_new_balance := v_card.balance - p_amount;
    
    -- Create transaction
    INSERT INTO gift_card_transactions (
        card_id, transaction_type, amount, balance_before, balance_after,
        description, location, staff_member, services_purchased, practitioners
    ) VALUES (
        v_card.id, 'redemption', -p_amount, v_card.balance, v_new_balance,
        p_description, p_location, p_staff_member, p_services, p_practitioners
    ) RETURNING id INTO v_transaction_id;
    
    -- Update card balance
    UPDATE gift_cards 
    SET balance = v_new_balance,
        last_used_at = NOW(),
        status = CASE WHEN v_new_balance = 0 THEN 'depleted' ELSE 'active' END
    WHERE id = v_card.id;
    
    -- Return success
    RETURN QUERY SELECT true, 'Success', v_new_balance, v_transaction_id;
END;
$$ LANGUAGE plpgsql;

-- Sample data for testing (remove in production)
/*
INSERT INTO gift_cards (card_number, pin, balance, original_value, customer_email, customer_name)
VALUES 
    ('BWG-1234-5678-9012', '1234', 100.00, 100.00, 'test@example.com', 'Test Customer'),
    ('BWG-2345-6789-0123', '5678', 50.00, 50.00, 'demo@example.com', 'Demo User');
*/