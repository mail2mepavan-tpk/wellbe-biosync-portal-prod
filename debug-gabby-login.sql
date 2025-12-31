-- Debug Gabby's login issue step by step

-- 1. Check if Gabby's record exists and what her actual password hash is
SELECT 
    'Gabby Record Check' as test_name,
    username,
    email,
    full_name,
    role,
    active,
    password_hash,
    LENGTH(password_hash) as hash_length
FROM staff 
WHERE username = 'gabymazur';

-- 2. Test what the password hash SHOULD be for her password
SELECT 
    'Expected Hash Test' as test_name,
    '$Be7926570!' as password,
    hash_password('$Be7926570!') as expected_hash,
    LENGTH(hash_password('$Be7926570!')) as expected_length;

-- 3. Compare stored vs expected hash
SELECT 
    'Hash Comparison' as test_name,
    CASE 
        WHEN s.password_hash = hash_password('$Be7926570!') THEN 'MATCH - Password is correct'
        ELSE 'NO MATCH - Password hash is wrong'
    END as hash_test,
    s.password_hash as stored_hash,
    hash_password('$Be7926570!') as expected_hash
FROM staff s
WHERE s.username = 'gabymazur';

-- 4. Test if we can authenticate her using the function
SELECT 
    'Authentication Function Test' as test_name,
    authenticate_staff('gabymazur', '$Be7926570!') as auth_result;

-- 5. Update her password to make sure it's correct
UPDATE staff 
SET password_hash = hash_password('$Be7926570!'),
    updated_at = NOW()
WHERE username = 'gabymazur';

-- 6. Verify the update worked
SELECT 
    'After Update Check' as test_name,
    username,
    CASE 
        WHEN password_hash = hash_password('$Be7926570!') THEN 'PASSWORD HASH IS CORRECT'
        ELSE 'PASSWORD HASH IS STILL WRONG'
    END as final_status,
    updated_at
FROM staff 
WHERE username = 'gabymazur';