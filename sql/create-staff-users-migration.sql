-- ==========================================
-- STAFF USER CREATION MIGRATION
-- Version: 1.0
-- Date: 2025-01-17
-- ==========================================
-- Creates staff users with proper roles and metadata
-- Run this in Supabase SQL Editor to set up test users

-- ==========================================
-- IMPORTANT: Update user metadata for existing users
-- ==========================================
-- If you have existing auth users, update their metadata:
-- Go to Authentication > Users in Supabase Dashboard
-- Click on each user and update their metadata

-- ==========================================
-- CREATE NEW STAFF USERS (STAGING ONLY)
-- ==========================================
-- Note: In production, create users through your auth flow
-- These are example SQL commands for testing

-- Function to create staff user with proper metadata
CREATE OR REPLACE FUNCTION create_staff_user(
    p_email text,
    p_password text,
    p_role text,
    p_location text DEFAULT NULL,
    p_full_name text DEFAULT NULL
) RETURNS uuid AS $$
DECLARE
    v_user_id uuid;
BEGIN
    -- This creates a user in auth.users
    -- Note: This is a simplified example. In production, use proper auth flow
    
    -- For testing, you'll need to:
    -- 1. Create user through Supabase Dashboard
    -- 2. Update their metadata with this SQL:
    
    -- Example metadata update (run after creating user in dashboard):
    RAISE NOTICE 'To set up user %, run this after creating in dashboard:', p_email;
    RAISE NOTICE 'UPDATE auth.users SET raw_user_meta_data = jsonb_build_object(
        ''role'', ''%'',
        ''location'', ''%'',
        ''full_name'', ''%''
    ) WHERE email = ''%'';', p_role, COALESCE(p_location, ''), COALESCE(p_full_name, ''), p_email;
    
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- ==========================================
-- EXAMPLE STAFF USERS FOR TESTING
-- ==========================================

-- Admin Users (see all locations)
SELECT create_staff_user(
    'admin@bewell.com',
    'TestPassword123!',
    'admin',
    NULL,
    'System Administrator'
);

SELECT create_staff_user(
    'dr.smith@bewell.com',
    'TestPassword123!',
    'admin',
    NULL,
    'Dr. Sarah Smith'
);

-- Doctor Users (see all locations)
SELECT create_staff_user(
    'dr.jones@bewell.com',
    'TestPassword123!',
    'doctor',
    NULL,
    'Dr. Michael Jones'
);

SELECT create_staff_user(
    'dr.wilson@bewell.com',
    'TestPassword123!',
    'doctor',
    NULL,
    'Dr. Emily Wilson'
);

-- Clinical Staff (see all locations)
SELECT create_staff_user(
    'nurse.brown@bewell.com',
    'TestPassword123!',
    'clinical',
    NULL,
    'Nancy Brown, RN'
);

SELECT create_staff_user(
    'clinical.davis@bewell.com',
    'TestPassword123!',
    'clinical',
    NULL,
    'Jennifer Davis, PA'
);

-- Front Desk Staff (location-specific)
-- Birmingham
SELECT create_staff_user(
    'frontdesk.birmingham@bewell.com',
    'TestPassword123!',
    'front_desk',
    'Birmingham',
    'Lisa Anderson'
);

SELECT create_staff_user(
    'reception.birmingham@bewell.com',
    'TestPassword123!',
    'front_desk',
    'Birmingham',
    'Mark Thompson'
);

-- Berkley
SELECT create_staff_user(
    'frontdesk.berkley@bewell.com',
    'TestPassword123!',
    'front_desk',
    'Berkley',
    'Susan Martinez'
);

SELECT create_staff_user(
    'reception.berkley@bewell.com',
    'TestPassword123!',
    'front_desk',
    'Berkley',
    'Robert Taylor'
);

-- UWM
SELECT create_staff_user(
    'frontdesk.uwm@bewell.com',
    'TestPassword123!',
    'front_desk',
    'UWM',
    'Patricia Garcia'
);

-- ==========================================
-- MANUAL STEPS TO CREATE USERS
-- ==========================================
-- Since Supabase doesn't allow direct user creation via SQL,
-- follow these steps for each user:

-- 1. Go to Supabase Dashboard > Authentication > Users
-- 2. Click "Add user" > "Create new user"
-- 3. Enter email and password from above
-- 4. After creation, find the user and copy their ID
-- 5. Run this SQL to update their metadata:

/*
-- Example for admin@bewell.com:
UPDATE auth.users 
SET 
    raw_user_meta_data = jsonb_build_object(
        'role', 'admin',
        'full_name', 'System Administrator'
    ),
    email_confirmed_at = NOW()
WHERE email = 'admin@bewell.com';

-- Example for frontdesk.birmingham@bewell.com:
UPDATE auth.users 
SET 
    raw_user_meta_data = jsonb_build_object(
        'role', 'front_desk',
        'location', 'Birmingham',
        'full_name', 'Lisa Anderson'
    ),
    email_confirmed_at = NOW()
WHERE email = 'frontdesk.birmingham@bewell.com';
*/

-- ==========================================
-- VERIFY USER METADATA
-- ==========================================
-- After creating users, verify their metadata:

SELECT 
    email,
    raw_user_meta_data->>'role' as role,
    raw_user_meta_data->>'location' as location,
    raw_user_meta_data->>'full_name' as full_name,
    email_confirmed_at,
    created_at
FROM auth.users
WHERE email LIKE '%@bewell.com'
ORDER BY 
    CASE raw_user_meta_data->>'role'
        WHEN 'admin' THEN 1
        WHEN 'doctor' THEN 2
        WHEN 'clinical' THEN 3
        WHEN 'front_desk' THEN 4
    END,
    email;

-- ==========================================
-- TEST ACCESS QUERIES
-- ==========================================
-- Use these to test that RLS policies work correctly:

-- Test as admin (should see all patients):
SET request.jwt.claims = '{"role": "admin", "email": "admin@bewell.com"}';
SELECT COUNT(*) as total_patients FROM master_patients;

-- Test as front desk Birmingham (should see only Birmingham patients):
SET request.jwt.claims = '{"role": "front_desk", "location": "Birmingham", "email": "frontdesk.birmingham@bewell.com"}';
SELECT COUNT(*) as birmingham_patients FROM master_patients WHERE first_visit_location = 'Birmingham';

-- Test as front desk Berkley (should see only Berkley patients):
SET request.jwt.claims = '{"role": "front_desk", "location": "Berkley", "email": "frontdesk.berkley@bewell.com"}';
SELECT COUNT(*) as berkley_patients FROM master_patients WHERE first_visit_location = 'Berkley';

-- Reset to default
RESET request.jwt.claims;

-- ==========================================
-- QUICK REFERENCE: USER ROLES & PERMISSIONS
-- ==========================================
/*
ADMIN:
- Full access to all patient records
- Can view private notes
- Can access all locations
- Can modify all data

DOCTOR:
- Full access to all patient records
- Can view private notes
- Can access all locations
- Clinical permissions

CLINICAL:
- Access to all patient records
- Cannot view private notes (is_private = true)
- Can access all locations
- Clinical permissions

FRONT_DESK:
- Access only to patients in their location
- Cannot view private notes
- Limited to administrative tasks
- Location-specific access only
*/

-- ==========================================
-- TROUBLESHOOTING
-- ==========================================
/*
If RLS policies aren't working:

1. Check user metadata:
   SELECT email, raw_user_meta_data FROM auth.users WHERE email = 'user@example.com';

2. Test JWT claims:
   -- In your app, log the decoded JWT to see actual claims

3. Verify RLS is enabled:
   SELECT tablename, rowsecurity 
   FROM pg_tables 
   WHERE schemaname = 'public' AND tablename LIKE 'master_%';

4. Check specific policy:
   SELECT * FROM pg_policies 
   WHERE tablename = 'master_patients' AND policyname LIKE '%front_desk%';
*/

-- Drop the helper function
DROP FUNCTION IF EXISTS create_staff_user;

-- ==========================================
-- PRODUCTION DEPLOYMENT NOTE
-- ==========================================
-- In production, users should be created through your 
-- application's auth flow, not SQL. This ensures:
-- 1. Proper password hashing
-- 2. Email verification
-- 3. Audit trail
-- 4. Security compliance