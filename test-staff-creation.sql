-- Test staff user creation and debug
-- Run this to create the admin and scozzetto users manually

-- First, let's check what columns we actually have now
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'staff' 
ORDER BY ordinal_position;

-- Test the create_staff_user function directly
SELECT create_staff_user(
    'admin',
    'admin@bewelllifestylecenters.com',
    'System Administrator', 
    'BeWell2024!ADMIN',
    'management',
    '{"admin": "delete", "staff-management": "delete"}'::jsonb,
    'system'
) as admin_result;

-- Test creating scozzetto user
SELECT create_staff_user(
    'scozzetto',
    'scozzetto@bewelllifestylecenters.com',
    'Silvio Cozzetto',
    '$Silco6$7', 
    'management',
    '{"admin": "delete", "staff-management": "delete"}'::jsonb,
    'system'
) as scozzetto_result;

-- Check if users were created
SELECT username, email, full_name, role, active 
FROM staff;

-- Final count
SELECT 'Final count:' as status,
       COUNT(*) as total_staff,
       COUNT(*) FILTER (WHERE active = true) as active_staff
FROM staff;