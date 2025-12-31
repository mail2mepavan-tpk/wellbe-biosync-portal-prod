-- SIMPLE SQL for Immediate Authentication Fix
-- This works with minimal database structure
-- Copy and paste this into Supabase SQL Editor

-- Create basic staff_users table 
CREATE TABLE IF NOT EXISTS staff_users (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'staff',
    location VARCHAR(100) DEFAULT 'all',
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    last_login TIMESTAMPTZ
);

-- Create basic indexes
CREATE INDEX IF NOT EXISTS idx_staff_users_username ON staff_users(username);
CREATE INDEX IF NOT EXISTS idx_staff_users_email ON staff_users(email);
CREATE INDEX IF NOT EXISTS idx_staff_users_active ON staff_users(active);

-- Insert existing users with their current passwords
INSERT INTO staff_users (username, password_hash, full_name, email, role, location, active) VALUES
('scozzetto', '$Silco6$7', 'Silvio Cozzetto', 'scozzetto@bewelllifestylecenters.com', 'admin', 'all', true),
('silvio', '$Be7926570', 'Silvio Cozzetto', 'silvio@bewelllifestylecenters.com', 'admin', 'all', true),
('bhamfront', '$Be7926570', 'Birmingham Front Desk', 'birmingham@bewelllifestylecenters.com', 'admin', 'Birmingham', true),
('gabymazur', '$Be7926570!', 'Gaby Mazur', 'info@bewelllifestylecenters.com', 'admin', 'all', true),
('rmoss', 'Rachel123', 'R. Moss', 'rmoss@bewelllifestylecenters.com', 'staff', 'all', true),
('cbailey', 'Carl123', 'Carl Bailey', 'cbailey@bewelllifestylecenters.com', 'staff', 'all', true),
('admin', '750Shelby', 'System Administrator', 'admin@bewelllifestylecenters.com', 'admin', 'all', true)
ON CONFLICT (username) DO UPDATE SET
    password_hash = EXCLUDED.password_hash,
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    role = EXCLUDED.role,
    location = EXCLUDED.location,
    active = EXCLUDED.active,
    updated_at = NOW();

-- Create SIMPLE authentication function (no account locking for now)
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
    -- Simple authentication - just check username/password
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

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON staff_users TO anon, authenticated;
GRANT EXECUTE ON FUNCTION authenticate_staff_user TO anon, authenticated;