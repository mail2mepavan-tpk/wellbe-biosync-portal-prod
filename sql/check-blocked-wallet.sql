-- Check if blocked test wallet exists
SELECT wallet_number, wallet_status, patient_id, created_at
FROM wallet_accounts 
WHERE wallet_number = '7034100000000006';

-- If it doesn't exist, this will create it:
INSERT INTO wallet_accounts (
    id, 
    patient_id, 
    wallet_number, 
    wallet_status, 
    wallet_pin_hash, 
    pin_retry_count, 
    locked_until, 
    created_at
) VALUES (
    'a6666666-6666-6666-6666-666666666666', 
    '66666666-6666-6666-6666-666666666666',
    '7034100000000006', 
    'blocked',
    NULL, -- No PIN for blocked wallet
    0, 
    NULL, 
    NOW()
)
ON CONFLICT (id) DO NOTHING;