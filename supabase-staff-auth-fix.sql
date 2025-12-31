-- SUPABASE STAFF AUTHENTICATION FIX
-- This script adds the missing columns needed for staff authentication
-- Run this in your Supabase SQL Editor

-- 1. Add missing columns to staff table
ALTER TABLE staff 
ADD COLUMN IF NOT EXISTS username TEXT UNIQUE,
ADD COLUMN IF NOT EXISTS password_hash TEXT,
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
        permissions,
        created_by,
        active
    ) VALUES (
        p_username,
        p_email,
        p_full_name,
        hash_password(p_password),
        p_role,
        p_permissions,
        p_created_by,
        true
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

-- 6. Create staff authentication function
CREATE OR REPLACE FUNCTION authenticate_staff(
    p_username TEXT,
    p_password TEXT
)
RETURNS JSONB AS $$
DECLARE
    user_record RECORD;
    hashed_password TEXT;
BEGIN
    -- Hash the provided password
    hashed_password := hash_password(p_password);
    
    -- Find user
    SELECT * INTO user_record 
    FROM staff 
    WHERE username = p_username 
    AND password_hash = hashed_password 
    AND active = true;
    
    IF NOT FOUND THEN
        -- Update login attempts
        UPDATE staff 
        SET login_attempts = login_attempts + 1,
            updated_at = NOW()
        WHERE username = p_username;
        
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Invalid username or password'
        );
    END IF;
    
    -- Check if account is locked
    IF user_record.locked_until IS NOT NULL AND user_record.locked_until > NOW() THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Account is locked. Please try again later.'
        );
    END IF;
    
    -- Update last login and reset attempts
    UPDATE staff 
    SET last_login = NOW(),
        login_attempts = 0,
        locked_until = NULL,
        updated_at = NOW()
    WHERE id = user_record.id;
    
    -- Return success with user data
    RETURN jsonb_build_object(
        'success', true,
        'user', jsonb_build_object(
            'id', user_record.id,
            'username', user_record.username,
            'email', user_record.email,
            'full_name', user_record.full_name,
            'role', user_record.role,
            'permissions', user_record.permissions
        )
    );
    
EXCEPTION
    WHEN OTHERS THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', SQLERRM
        );
END;
$$ LANGUAGE plpgsql;

-- 7. Create default admin user if not exists
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM staff WHERE username = 'admin') THEN
        PERFORM create_staff_user(
            'admin',
            'admin@bewelllifestylecenters.com',
            'System Administrator',
            'BeWell2024!ADMIN',
            'management',
            '{"admin": "delete", "staff-management": "delete", "inventory": "delete", "tasks": "delete", "front-desk": "delete", "checkin": "delete", "members": "delete", "checklists": "delete", "cafe-operations": "delete"}'::jsonb,
            'system'
        );
    END IF;
END $$;

-- 8. Update RLS policies to be more secure
DROP POLICY IF EXISTS "Public read access" ON staff;
DROP POLICY IF EXISTS "Public insert access" ON staff;
DROP POLICY IF EXISTS "Public update access" ON staff;

-- Create more secure policies
CREATE POLICY "Staff can read all staff" ON staff FOR SELECT USING (true);
CREATE POLICY "Management can manage staff" ON staff FOR ALL USING (
    EXISTS (
        SELECT 1 FROM staff 
        WHERE staff.role IN ('management', 'admin')
    )
);

-- 9. Create function to test connection
CREATE OR REPLACE FUNCTION test_staff_connection()
RETURNS JSONB AS $$
BEGIN
    RETURN jsonb_build_object(
        'success', true,
        'message', 'Staff authentication system is working!',
        'timestamp', NOW(),
        'total_staff', (SELECT COUNT(*) FROM staff),
        'active_staff', (SELECT COUNT(*) FROM staff WHERE active = true)
    );
END;
$$ LANGUAGE plpgsql;

-- Success message
SELECT 'Staff authentication system setup complete!' as message,
       COUNT(*) as total_staff,
       COUNT(*) FILTER (WHERE active = true) as active_staff
FROM staff;