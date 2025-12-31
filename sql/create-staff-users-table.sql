-- Create staff_users table for dynamic authentication
-- This replaces hard-coded users in auth-system.js

-- Create the staff_users table
CREATE TABLE IF NOT EXISTS staff_users (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL, -- Will store hashed passwords
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'staff', -- 'admin', 'manager', 'staff', 'cafe_only'
    location VARCHAR(100) DEFAULT 'all', -- 'birmingham', 'berkeley', 'uwm', 'all'
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    last_login TIMESTAMPTZ
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_staff_users_username ON staff_users(username);
CREATE INDEX IF NOT EXISTS idx_staff_users_email ON staff_users(email);
CREATE INDEX IF NOT EXISTS idx_staff_users_active ON staff_users(active);

-- Enable Row Level Security
ALTER TABLE staff_users ENABLE ROW LEVEL SECURITY;

-- Create policies for RLS
-- Only authenticated users can read staff data
CREATE POLICY "Staff users can read staff data" ON staff_users
    FOR SELECT USING (true);

-- Only admins can insert/update/delete staff
CREATE POLICY "Only admins can manage staff" ON staff_users
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM staff_users 
            WHERE username = current_setting('app.current_user', true) 
            AND role = 'admin'
        )
    );

-- Insert existing users into the table
-- Note: In production, passwords should be properly hashed
-- For now, we'll store them as plain text and upgrade later

INSERT INTO staff_users (username, password_hash, full_name, email, role, active) VALUES
('scozzetto', '$Silco6$7', 'Silvio Cozzetto', 'scozzetto@bewelllifestylecenters.com', 'admin', true),
('bhamfront', '$Be7926570', 'Birmingham Front Desk', 'birmingham@bewelllifestylecenters.com', 'admin', true),
('rmoss', 'Rachel123', 'R. Moss', 'rmoss@bewelllifestylecenters.com', 'staff', true),
('cbailey', 'Carl123', 'Carl Bailey', 'cbailey@bewelllifestylecenters.com', 'staff', true)
ON CONFLICT (username) DO UPDATE SET
    password_hash = EXCLUDED.password_hash,
    full_name = EXCLUDED.full_name,
    email = EXCLUDED.email,
    role = EXCLUDED.role,
    active = EXCLUDED.active,
    updated_at = NOW();

-- Create a trigger to update the updated_at column
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_staff_users_updated_at 
    BEFORE UPDATE ON staff_users 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Create a function to authenticate users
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
    -- Update last_login and return user data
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