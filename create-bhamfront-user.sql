-- Create bhamfront user in the database
-- The user doesn't exist, that's why login is failing!

INSERT INTO staff (
    username,
    email,
    full_name,
    role,
    active,
    password_hash,
    created_at,
    updated_at
) VALUES (
    'bhamfront',
    'birmingham@bewelllifestylecenters.com',
    'Birmingham Front Desk',
    'admin',
    true,
    '$2a$10$ZXk5wcVencTjrwl1ZEGlqOq7u8RG0ejxTd4mWSIRsZ7t0fjAAHO4u',
    NOW(),
    NOW()
) ON CONFLICT (username) DO UPDATE SET
    role = 'admin',
    active = true,
    password_hash = '$2a$10$ZXk5wcVencTjrwl1ZEGlqOq7u8RG0ejxTd4mWSIRsZ7t0fjAAHO4u',
    updated_at = NOW();

-- Verify the user was created
SELECT username, email, full_name, role, active, 
       LENGTH(password_hash) as hash_length,
       created_at
FROM staff 
WHERE username = 'bhamfront';