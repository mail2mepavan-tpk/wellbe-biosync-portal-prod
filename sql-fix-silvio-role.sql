-- Fix Silvio's Role to Admin
-- Copy and paste this into Supabase SQL Editor

-- Update Silvio's accounts to admin role
UPDATE staff_users 
SET role = 'admin' 
WHERE username IN ('scozzetto', 'silvio') 
   OR email IN ('scozzetto@bewelllifestylecenters.com', 'silvio@bewelllifestylecenters.com');

-- Verify the changes
SELECT username, full_name, email, role, active 
FROM staff_users 
WHERE username IN ('scozzetto', 'silvio') 
   OR email IN ('scozzetto@bewelllifestylecenters.com', 'silvio@bewelllifestylecenters.com');