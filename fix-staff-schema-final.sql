-- SUPABASE STAFF AUTHENTICATION FIX - CORRECTED VERSION
-- This script adds the missing columns needed for staff authentication
-- Run this in your Supabase SQL Editor

-- 1. Add missing columns to staff table (INCLUDING active column)
ALTER TABLE staff 
ADD COLUMN IF NOT EXISTS username TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS password_hash TEXT,
ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'staff',
ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS permissions JSONB DEFAULT '{}',
ADD COLUMN IF NOT EXISTS created_by TEXT,
ADD COLUMN IF NOT EXISTS updated_by TEXT,
ADD COLUMN IF NOT EXISTS last_login TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS login_attempts INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS locked_until TIMESTAMPTZ;

-- 2. Update the role constraint to include management
ALTER TABLE staff DROP CONSTRAINT IF EXISTS staff_role_check;
ALTER TABLE staff ADD CONSTRAINT staff_role_check 
CHECK (role IN ('staff', 'admin', 'management', 'custom'));

-- 3. Create unique index on username (if not exists)
CREATE UNIQUE INDEX IF NOT EXISTS idx_staff_username ON staff(username);

-- 4. Add password hashing function
CREATE OR REPLACE FUNCTION hash_password(password TEXT)
RETURNS TEXT AS $$
BEGIN
    -- Simple SHA-256 hash for compatibility with existing system
    RETURN encode(digest(password, 'sha256'), 'hex');
END;
$$ LANGUAGE plpgsql;

-- 5. Create staff user creation function
CREATE OR REPLACE FUNCTION create_staff_user(
    p_username TEXT,
    p_email TEXT,
    p_full_name TEXT,
    p_password TEXT,
    p_role TEXT DEFAULT 'staff',
    p_permissions JSONB DEFAULT '{}',
    p_created_by TEXT DEFAULT 'system'
)
RETURNS JSONB AS $$
DECLARE
    new_user_id UUID;
    result JSONB;
BEGIN
    -- Check if username already exists
    IF EXISTS (SELECT 1 FROM staff WHERE username = p_username) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Username already exists'
        );
    END IF;
    
    -- Check if email already exists  
    IF EXISTS (SELECT 1 FROM staff WHERE email = p_email) THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Email already exists'
        );
    END IF;
    
    -- Insert new user
    INSERT INTO staff (
        username, 
        email, 
        full_name, 
        password_hash, 
        role, 
        active,
        permissions,
        created_by
    ) VALUES (
        p_username,
        p_email,
        p_full_name,
        hash_password(p_password),
        p_role,
        true,
        p_permissions,
        p_created_by
    ) RETURNING id INTO new_user_id;
    
    -- Return success
    RETURN jsonb_build_object(
        'success', true,
        'user_id', new_user_id,
        'username', p_username,
        'message', 'Staff user created successfully'
    );
    
EXCEPTION
    WHEN OTHERS THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', SQLERRM
        );
END;
$$ LANGUAGE plpgsql;

-- 6. Create default admin user if not exists
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM staff WHERE username = 'admin') THEN
        PERFORM create_staff_user(
            'admin',
            'admin@bewelllifestylecenters.com',
            'System Administrator',
            'BeWell2024!ADMIN',
            'management',
            '{"admin": "delete", "staff-management": "delete"}'::jsonb,
            'system'
        );
    END IF;
END $$;

-- 7. Create emergency scozzetto user
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM staff WHERE username = 'scozzetto') THEN
        PERFORM create_staff_user(
            'scozzetto',
            'scozzetto@bewelllifestylecenters.com',
            'Silvio Cozzetto',
            '$Silco6$7',
            'management',
            '{"admin": "delete", "staff-management": "delete"}'::jsonb,
            'system'
        );
    END IF;
END $$;

-- Success message (now checking for active column properly)
SELECT 'Staff authentication system setup complete!' as message,
       COUNT(*) as total_staff,
       COALESCE(COUNT(*) FILTER (WHERE active = true), COUNT(*)) as active_staff
FROM staff;