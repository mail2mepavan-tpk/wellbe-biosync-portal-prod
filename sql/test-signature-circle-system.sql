-- ==========================================
-- SIGNATURE CIRCLE SYSTEM TESTING QUERIES
-- ==========================================

-- 1. First, let's see if we have any existing patients
SELECT id, first_name, last_name, email 
FROM master_patients 
LIMIT 5;

-- 2. Create a test patient for Signature Circle
INSERT INTO master_patients (
    first_name, 
    last_name, 
    email, 
    phone,
    date_of_birth,
    preferred_location
)
VALUES (
    'John',
    'Doe',
    'john.doe@example.com',
    '248-555-1001',
    '1980-01-15',
    'Birmingham'
)
ON CONFLICT (email) DO NOTHING
RETURNING id, first_name, last_name, email;

-- 3. Get the patient ID we just created (or existing one)
-- Copy the UUID from the result above and use it below

-- 4. Join Signature Circle without a referral
-- Replace the UUID below with the actual patient ID from step 2
SELECT * FROM join_signature_circle(
    'PASTE-ACTUAL-UUID-HERE'::UUID,  -- Replace this
    NULL,                             -- No referral code
    true,                             -- Enable auto-reload
    25.00                            -- Initial balance $25
);

-- 5. Check the patient's Signature Circle status
SELECT 
    id,
    first_name || ' ' || last_name as name,
    email,
    signature_circle_id,
    signature_circle_status,
    signature_circle_joined_at,
    signature_circle_auto_reload
FROM master_patients
WHERE email = 'john.doe@example.com';

-- 6. Check the gift card that was created
SELECT 
    gc.card_number,
    gc.balance,
    gc.status,
    gc.card_type
FROM gift_cards gc
JOIN patient_gift_cards pgc ON gc.id = pgc.card_id
JOIN master_patients mp ON pgc.patient_id = mp.id
WHERE mp.email = 'john.doe@example.com';

-- 7. Create another test patient to test referrals
INSERT INTO master_patients (
    first_name, 
    last_name, 
    email, 
    phone,
    date_of_birth,
    preferred_location
)
VALUES (
    'Jane',
    'Smith',
    'jane.smith@example.com',
    '248-555-1002',
    '1985-03-20',
    'Berkley'
)
ON CONFLICT (email) DO NOTHING
RETURNING id, first_name, last_name, email;

-- 8. Join with referral (get John's SC ID from step 5 and Jane's patient ID from step 7)
-- Replace both values below
SELECT * FROM join_signature_circle(
    'JANE-PATIENT-UUID-HERE'::UUID,     -- Jane's patient ID
    'BSC-XXXX-XXXX',                    -- John's Signature Circle ID (from step 5)
    true,                               -- Enable auto-reload
    0.00                               -- No initial balance (will get $10 referral bonus)
);

-- 9. Check referral was tracked
SELECT 
    r.*,
    referrer.first_name || ' ' || referrer.last_name as referrer_name,
    referred.first_name || ' ' || referred.last_name as referred_name
FROM signature_circle_referrals r
JOIN master_patients referrer ON r.referrer_id = referrer.id
JOIN master_patients referred ON r.referred_id = referred.id;

-- 10. Check both members' balances after referral
SELECT 
    mp.first_name || ' ' || mp.last_name as name,
    mp.signature_circle_id,
    mp.signature_circle_referral_count,
    mp.signature_circle_total_earned,
    gc.balance as card_balance
FROM master_patients mp
JOIN patient_gift_cards pgc ON mp.id = pgc.patient_id
JOIN gift_cards gc ON pgc.card_id = gc.id
WHERE mp.signature_circle_status = 'active'
ORDER BY mp.signature_circle_joined_at;

-- 11. Test the checkout process with 10% discount
-- Use John's patient ID
SELECT * FROM process_signature_circle_checkout(
    'JOHN-PATIENT-UUID-HERE'::UUID,     -- John's patient ID
    100.00,                             -- Original amount
    'Birmingham',                       -- Location
    'Test Staff',                       -- Staff member
    ARRAY['Chiropractic', 'Massage']    -- Services
);

-- 12. View the dashboard
SELECT * FROM signature_circle_dashboard;

-- 13. Check gift card transactions
SELECT 
    gct.created_at,
    gct.transaction_type,
    gct.amount,
    gct.balance_before,
    gct.balance_after,
    gct.description,
    gc.card_number
FROM gift_card_transactions gct
JOIN gift_cards gc ON gct.card_id = gc.id
WHERE gc.card_type = 'signature_circle'
ORDER BY gct.created_at DESC;