-- ==========================================
-- SIGNATURE CIRCLE QUICK TEST
-- Run these queries one at a time
-- ==========================================

-- STEP 1: Create test patients and join Signature Circle
DO $$
DECLARE
    v_john_id UUID;
    v_jane_id UUID;
    v_john_sc_id TEXT;
    v_result RECORD;
BEGIN
    -- Create John Doe
    INSERT INTO master_patients (
        first_name, last_name, email, phone, date_of_birth, preferred_location
    )
    VALUES (
        'John', 'Doe', 'john.doe.sc@example.com', '248-555-1001', '1980-01-15', 'Birmingham'
    )
    ON CONFLICT (email) DO UPDATE 
    SET first_name = EXCLUDED.first_name
    RETURNING id INTO v_john_id;
    
    RAISE NOTICE 'John Doe ID: %', v_john_id;
    
    -- John joins Signature Circle (no referral)
    SELECT * INTO v_result FROM join_signature_circle(
        v_john_id,
        NULL,    -- No referral
        true,    -- Auto-reload enabled
        50.00    -- Initial balance
    );
    
    v_john_sc_id := v_result.signature_circle_id;
    RAISE NOTICE 'John joined SC with ID: %', v_john_sc_id;
    RAISE NOTICE 'Message: %', v_result.message;
    
    -- Create Jane Smith
    INSERT INTO master_patients (
        first_name, last_name, email, phone, date_of_birth, preferred_location
    )
    VALUES (
        'Jane', 'Smith', 'jane.smith.sc@example.com', '248-555-1002', '1985-03-20', 'Berkley'
    )
    ON CONFLICT (email) DO UPDATE 
    SET first_name = EXCLUDED.first_name
    RETURNING id INTO v_jane_id;
    
    RAISE NOTICE 'Jane Smith ID: %', v_jane_id;
    
    -- Jane joins with John's referral
    SELECT * INTO v_result FROM join_signature_circle(
        v_jane_id,
        v_john_sc_id,  -- John's referral code
        true,          -- Auto-reload enabled
        0.00           -- No initial balance (will get $10 bonus)
    );
    
    RAISE NOTICE 'Jane joined SC with ID: %', v_result.signature_circle_id;
    RAISE NOTICE 'Message: %', v_result.message;
    RAISE NOTICE 'Referral bonus: $%', v_result.referrer_bonus;
END $$;

-- STEP 2: Check the results
SELECT 
    mp.first_name || ' ' || mp.last_name as member_name,
    mp.email,
    mp.signature_circle_id,
    mp.signature_circle_referral_count as referrals_made,
    mp.signature_circle_total_earned as total_earned,
    gc.balance as current_balance,
    mp.signature_circle_joined_at as joined_date
FROM master_patients mp
LEFT JOIN patient_gift_cards pgc ON mp.id = pgc.patient_id AND pgc.is_primary = true
LEFT JOIN gift_cards gc ON pgc.card_id = gc.id
WHERE mp.signature_circle_status = 'active'
ORDER BY mp.signature_circle_joined_at;

-- STEP 3: Check referral details
SELECT 
    r.referral_date,
    referrer.first_name || ' ' || referrer.last_name as referrer,
    referred.first_name || ' ' || referred.last_name as referred,
    r.referrer_credit_amount,
    r.referred_credit_amount,
    r.status
FROM signature_circle_referrals r
JOIN master_patients referrer ON r.referrer_id = referrer.id
JOIN master_patients referred ON r.referred_id = referred.id;

-- STEP 4: Test the 10% discount checkout
DO $$
DECLARE
    v_john_id UUID;
    v_result RECORD;
BEGIN
    -- Get John's patient ID
    SELECT id INTO v_john_id 
    FROM master_patients 
    WHERE email = 'john.doe.sc@example.com';
    
    -- Process a checkout with automatic discount
    SELECT * INTO v_result FROM process_signature_circle_checkout(
        v_john_id,
        100.00,                             -- Original amount $100
        'Birmingham',                       -- Location
        'Test Staff',                       -- Staff member
        ARRAY['Chiropractic', 'Massage']    -- Services
    );
    
    RAISE NOTICE 'Checkout result: %', v_result.message;
    RAISE NOTICE 'Original amount: $100.00';
    RAISE NOTICE 'Discount amount: $%', v_result.discount_amount;
    RAISE NOTICE 'Final amount: $%', v_result.final_amount;
    RAISE NOTICE 'Amount paid from card: $%', v_result.amount_paid;
    RAISE NOTICE 'Remaining to pay: $%', v_result.remaining_to_pay;
END $$;

-- STEP 5: View all transactions
SELECT 
    gct.created_at,
    gc.card_number as member_id,
    mp.first_name || ' ' || mp.last_name as member_name,
    gct.transaction_type,
    gct.amount,
    gct.balance_before,
    gct.balance_after,
    gct.description
FROM gift_card_transactions gct
JOIN gift_cards gc ON gct.card_id = gc.id
JOIN patient_gift_cards pgc ON gc.id = pgc.card_id
JOIN master_patients mp ON pgc.patient_id = mp.id
WHERE gc.card_type = 'signature_circle'
ORDER BY gct.created_at DESC;