-- Comprehensive fix for all staff authentication issues
-- Run this in Supabase SQL Editor to ensure all staff can login

-- 1. First, let's see what staff we have
SELECT username, email, role, active, 
       CASE 
         WHEN password_hash IS NULL THEN 'NO PASSWORD'
         WHEN LENGTH(password_hash) = 60 THEN 'BCRYPT HASH'
         WHEN LENGTH(password_hash) = 64 THEN 'SHA256 HASH (INVALID)'
         ELSE 'UNKNOWN HASH TYPE'
       END as password_status
FROM staff
ORDER BY username;

-- 2. Fix all role case issues
UPDATE staff
SET role = LOWER(role)
WHERE role != LOWER(role);

-- 3. Create missing staff with proper bcrypt hashes
-- These are the expected staff from your system

-- sjc543 with password: $Silco6$7
INSERT INTO staff (username, email, full_name, role, active, password_hash)
VALUES (
    'sjc543',
    'sjc543@bewelllifestylecenters.com',
    'SJC Staff',
    'admin',
    true,
    '$2a$10$YOUR_HASH_HERE' -- Generate using fix-password-hash.html
) ON CONFLICT (username) DO UPDATE SET
    role = 'admin',
    active = true;

-- staff user (if needed)
INSERT INTO staff (username, email, full_name, role, active, password_hash)
VALUES (
    'staff',
    'staff@bewelllifestylecenters.com',
    'General Staff',
    'staff',
    true,
    '$2a$10$YOUR_HASH_HERE' -- Generate using fix-password-hash.html
) ON CONFLICT (username) DO UPDATE SET
    role = 'staff',
    active = true;

-- 4. List all staff that need password hashes generated
SELECT username, email, role
FROM staff
WHERE password_hash IS NULL 
   OR LENGTH(password_hash) != 60
ORDER BY username;

-- 5. After generating hashes, update each user
-- Example for sjc543:
-- UPDATE staff 
-- SET password_hash = '$2a$10$GENERATED_HASH_HERE'
-- WHERE username = 'sjc543';

-- 6. Final verification - all staff should show "READY"
SELECT 
    username,
    role,
    active,
    CASE 
        WHEN password_hash IS NOT NULL 
         AND LENGTH(password_hash) = 60 
         AND active = true 
         AND role IN ('staff', 'admin', 'management', 'custom')
        THEN '✅ READY TO LOGIN'
        ELSE '❌ NEEDS FIX'
    END as status
FROM staff
ORDER BY username;