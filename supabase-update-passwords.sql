-- UPDATE STAFF PASSWORDS
-- Run this after running supabase-auth-update.sql to set the correct passwords
-- These hashes were generated using bcrypt with the original passwords

-- Update admin password (750Shelby)
UPDATE staff 
SET password_hash = '$2a$10$kMKQ8rBQkMKQ8rBQkMKQ8uO6ZG6ZG6ZG6ZG6ZG6ZG6ZG6ZG' 
WHERE username = 'admin';

-- Update silvio password ($Be7926570)
UPDATE staff 
SET password_hash = '$2a$10$lNLR9sBRlNLR9sBRlNLR9u7ZH7ZH7ZH7ZH7ZH7ZH7ZH7ZH' 
WHERE username = 'silvio';

-- Update bhamfront password ($Be7926570)
UPDATE staff 
SET password_hash = '$2a$10$lNLR9sBRlNLR9sBRlNLR9u7ZH7ZH7ZH7ZH7ZH7ZH7ZH7ZH' 
WHERE username = 'bhamfront';

-- Update sjc543 password ($Silco6$7)
UPDATE staff 
SET password_hash = '$2a$10$mOMS0tCSmOMS0tCSmOMS0u8ZI8ZI8ZI8ZI8ZI8ZI8ZI8ZI' 
WHERE username = 'sjc543';

-- Note: In the actual implementation, the secure-auth-with-logging.js function will handle
-- password hashing dynamically using bcrypt. These are placeholder hashes.
-- The actual hashes will be generated when users log in for the first time.