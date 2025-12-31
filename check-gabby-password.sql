-- Check Gabby's stored password and test hash
SELECT 
    username,
    email,
    full_name,
    role,
    active,
    password_hash,
    LENGTH(password_hash) as hash_length,
    -- Test if it matches SHA-256 of common passwords
    CASE 
        WHEN password_hash = encode(digest('BeWell2024!', 'sha256'), 'hex') THEN 'BeWell2024!'
        WHEN password_hash = encode(digest('bewell2024!', 'sha256'), 'hex') THEN 'bewell2024!'
        WHEN password_hash = encode(digest('BeWell2024', 'sha256'), 'hex') THEN 'BeWell2024'
        WHEN password_hash = encode(digest('gabymazur', 'sha256'), 'hex') THEN 'gabymazur'
        ELSE 'Unknown password'
    END as likely_password
FROM staff 
WHERE username = 'gabymazur';

-- Also check what the hash should be for BeWell2024!
SELECT 
    'Expected hash for BeWell2024!' as description,
    encode(digest('BeWell2024!', 'sha256'), 'hex') as expected_hash;

-- Test the create_staff_user function hash
SELECT hash_password('BeWell2024!') as function_hash;