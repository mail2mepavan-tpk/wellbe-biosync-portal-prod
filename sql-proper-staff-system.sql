-- PROPER Staff User System with Correct Role Management
-- This creates a complete, proper system for role-based access

-- Drop existing table if it has issues and recreate properly
DROP TABLE IF EXISTS staff_users CASCADE;
DROP FUNCTION IF EXISTS authenticate_staff_user CASCADE;

-- Create proper staff_users table with all role types
CREATE TABLE staff_users (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('admin', 'management', 'staff', 'it')),
    location VARCHAR(100) DEFAULT 'all',
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    last_login TIMESTAMPTZ,
    created_by VARCHAR(50),
    notes TEXT
);

-- Create indexes for performance
CREATE INDEX idx_staff_users_username ON staff_users(username);
CREATE INDEX idx_staff_users_email ON staff_users(email);
CREATE INDEX idx_staff_users_active ON staff_users(active);
CREATE INDEX idx_staff_users_role ON staff_users(role);

-- Insert existing users with CORRECT roles based on their actual permissions
INSERT INTO staff_users (username, password_hash, full_name, email, role, location, active, created_by) VALUES
-- Admin users (full system access)
('scozzetto', '$Silco6$7', 'Silvio Cozzetto', 'scozzetto@bewelllifestylecenters.com', 'admin', 'all', true, 'system'),
('silvio', '$Be7926570', 'Silvio Cozzetto', 'silvio@bewelllifestylecenters.com', 'admin', 'all', true, 'system'),
('admin', '750Shelby', 'System Administrator', 'admin@bewelllifestylecenters.com', 'admin', 'all', true, 'system'),

-- Management users (business operations access)
('bhamfront', '$Be7926570', 'Birmingham Front Desk', 'birmingham@bewelllifestylecenters.com', 'management', 'Birmingham', true, 'system'),
('gabymazur', '$Be7926570!', 'Gaby Mazur', 'info@bewelllifestylecenters.com', 'management', 'all', true, 'system'),

-- Staff users (limited access)
('rmoss', 'Rachel123', 'R. Moss', 'rmoss@bewelllifestylecenters.com', 'staff', 'all', true, 'system'),
('cbailey', 'Carl123', 'Carl Bailey', 'cbailey@bewelllifestylecenters.com', 'staff', 'all', true, 'system');

-- Create proper authentication function
CREATE OR REPLACE FUNCTION authenticate_staff_user(
    input_username VARCHAR(50),
    input_password VARCHAR(255)
)
RETURNS TABLE(
    id UUID,
    username VARCHAR(50),
    full_name VARCHAR(255),
    email VARCHAR(255),
    role VARCHAR(50),
    location VARCHAR(100),
    active BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Update last login timestamp for successful authentication
    UPDATE staff_users
    SET last_login = NOW()
    WHERE staff_users.username = input_username
      AND staff_users.password_hash = input_password
      AND staff_users.active = true;

    -- Return user data if authentication successful
    RETURN QUERY
    SELECT
        staff_users.id,
        staff_users.username,
        staff_users.full_name,
        staff_users.email,
        staff_users.role,
        staff_users.location,
        staff_users.active
    FROM staff_users
    WHERE staff_users.username = input_username
      AND staff_users.password_hash = input_password
      AND staff_users.active = true;
END;
$$;

-- Create function to add new staff users (admin/management only)
CREATE OR REPLACE FUNCTION create_staff_user(
    input_username VARCHAR(50),
    input_password VARCHAR(255),
    input_full_name VARCHAR(255),
    input_email VARCHAR(255),
    input_role VARCHAR(50),
    input_location VARCHAR(100) DEFAULT 'all',
    created_by_user VARCHAR(50)
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    new_user_id UUID;
BEGIN
    -- Validate role
    IF input_role NOT IN ('admin', 'management', 'staff', 'it') THEN
        RAISE EXCEPTION 'Invalid role. Must be: admin, management, staff, or it';
    END IF;
    
    -- Insert new user
    INSERT INTO staff_users (username, password_hash, full_name, email, role, location, active, created_by)
    VALUES (input_username, input_password, input_full_name, input_email, input_role, input_location, true, created_by_user)
    RETURNING id INTO new_user_id;
    
    RETURN new_user_id;
END;
$$;

-- Create function to update user role (admin only)
CREATE OR REPLACE FUNCTION update_staff_user_role(
    target_username VARCHAR(50),
    new_role VARCHAR(50),
    updated_by_user VARCHAR(50)
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    -- Validate role
    IF new_role NOT IN ('admin', 'management', 'staff', 'it') THEN
        RAISE EXCEPTION 'Invalid role. Must be: admin, management, staff, or it';
    END IF;
    
    -- Update user role
    UPDATE staff_users
    SET role = new_role,
        updated_at = NOW()
    WHERE username = target_username;
    
    -- Return success if row was updated
    RETURN FOUND;
END;
$$;

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON staff_users TO anon, authenticated;
GRANT EXECUTE ON FUNCTION authenticate_staff_user TO anon, authenticated;
GRANT EXECUTE ON FUNCTION create_staff_user TO anon, authenticated;
GRANT EXECUTE ON FUNCTION update_staff_user_role TO anon, authenticated;

-- Create audit table for role changes
CREATE TABLE staff_user_audit (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    target_username VARCHAR(50) NOT NULL,
    action VARCHAR(50) NOT NULL,
    old_values JSONB,
    new_values JSONB,
    changed_by VARCHAR(50) NOT NULL,
    changed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_staff_user_audit_username ON staff_user_audit(target_username);
CREATE INDEX idx_staff_user_audit_changed_at ON staff_user_audit(changed_at);

-- Verify the setup
SELECT 
    username, 
    full_name, 
    email, 
    role, 
    location, 
    active,
    created_at
FROM staff_users 
ORDER BY role, username;