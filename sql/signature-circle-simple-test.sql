-- ==========================================
-- SUPER SIMPLE SIGNATURE CIRCLE TEST
-- Just copy and run this entire block
-- ==========================================

-- This creates everything automatically and shows you the results
WITH test_setup AS (
    -- Create a test member
    INSERT INTO master_patients (
        first_name, 
        last_name, 
        email, 
        phone,
        date_of_birth,
        preferred_location
    )
    VALUES (
        'Test',
        'Member',
        'test.member@bewell.com',
        '248-555-0001',
        '1990-01-01',
        'Birmingham'
    )
    ON CONFLICT (email) 
    DO UPDATE SET first_name = 'Test'
    RETURNING id
)
-- Join Signature Circle
SELECT * FROM join_signature_circle(
    (SELECT id FROM test_setup),  -- Uses the ID we just created
    NULL,                         -- No referral code
    true,                         -- Enable auto-reload
    25.00                        -- Start with $25
);

-- Now check what happened
SELECT 
    'Your Signature Circle ID: ' || signature_circle_id as info,
    'QR Code Link: ' || signature_circle_qr_code as qr_link,
    'Current Balance: $' || COALESCE(gc.balance::text, '0') as balance
FROM master_patients mp
LEFT JOIN patient_gift_cards pgc ON mp.id = pgc.patient_id
LEFT JOIN gift_cards gc ON pgc.card_id = gc.id
WHERE mp.email = 'test.member@bewell.com';