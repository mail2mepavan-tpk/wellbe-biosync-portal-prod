-- Fix Gabby's password to her actual password
-- Run this in Supabase SQL Editor

-- Update Gabby's password to the correct one
UPDATE staff 
SET password_hash = hash_password('$Be7926570!'),
    updated_at = NOW(),
    updated_by = 'password_fix'
WHERE username = 'gabymazur';

-- Verify the update worked
SELECT 
    username,
    email,
    full_name,
    role,
    'Password updated to $Be7926570!' as password_status,
    updated_at
FROM staff 
WHERE username = 'gabymazur';

-- Test that the password hash matches
SELECT 
    CASE 
        WHEN password_hash = hash_password('$Be7926570!') THEN '✅ Password hash matches $Be7926570!'
        ELSE '❌ Password hash does NOT match'
    END as password_test
FROM staff 
WHERE username = 'gabymazur';