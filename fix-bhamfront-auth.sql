-- Fix bhamfront authentication issues
-- Run this in Supabase SQL Editor

-- 1. Update role from ADMIN to admin (lowercase)
UPDATE staff 
SET role = 'admin'
WHERE username = 'bhamfront';

-- 2. Verify the fix
SELECT 
    username,
    email,
    role,
    active,
    LENGTH(password_hash) AS hash_length,
    LEFT(password_hash, 20) AS hash_preview,
    CASE 
        WHEN password_hash IS NULL THEN 'NO HASH'
        WHEN LENGTH(password_hash) = 60 THEN 'VALID HASH LENGTH'
        ELSE 'INVALID HASH LENGTH'
    END AS hash_status,
    CASE
        WHEN role IN ('staff', 'admin', 'management', 'custom') THEN 'VALID ROLE'
        ELSE 'INVALID ROLE: ' || role
    END AS role_status
FROM staff 
WHERE username IN ('admin', 'bhamfront', 'sjc543', 'staff')
ORDER BY username;

-- 3. Check for any other users with uppercase roles
SELECT username, role
FROM staff
WHERE role != LOWER(role);

-- 4. Fix all uppercase roles (if any found)
UPDATE staff
SET role = LOWER(role)
WHERE role != LOWER(role);

-- 5. Final verification - all users with their auth status
SELECT 
    username,
    role,
    active,
    CASE 
        WHEN password_hash IS NOT NULL AND active = true AND role IN ('staff', 'admin', 'management', 'custom') 
        THEN '✅ READY TO LOGIN'
        ELSE '❌ MISSING: ' || 
            CASE WHEN password_hash IS NULL THEN 'PASSWORD ' ELSE '' END ||
            CASE WHEN active = false THEN 'INACTIVE ' ELSE '' END ||
            CASE WHEN role NOT IN ('staff', 'admin', 'management', 'custom') THEN 'INVALID_ROLE' ELSE '' END
    END AS auth_status
FROM staff
ORDER BY username;