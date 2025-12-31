-- Complete Staff Table Schema Fix for Be Well LifeStyle Centers
-- Creates all required columns for staff management system
-- Created: October 14, 2025

-- First, let's see what we have
SELECT column_name, data_type, is_nullable, column_default 
FROM information_schema.columns 
WHERE table_name = 'staff' 
ORDER BY ordinal_position;

-- Create the staff table if it doesn't exist
CREATE TABLE IF NOT EXISTS staff (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name TEXT NOT NULL,
    email TEXT,
    role TEXT DEFAULT 'staff',
    is_active BOOLEAN DEFAULT true,
    requires_password_change BOOLEAN DEFAULT false,
    failed_login_attempts INTEGER DEFAULT 0,
    session_timeout_minutes INTEGER DEFAULT 30,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    password_changed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add missing columns if they don't exist
DO $$
BEGIN
    -- Add username column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'staff' AND column_name = 'username') THEN
        ALTER TABLE staff ADD COLUMN username TEXT UNIQUE NOT NULL DEFAULT 'temp_user_' || gen_random_uuid()::text;
    END IF;
    
    -- Add password_hash column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'staff' AND column_name = 'password_hash') THEN
        ALTER TABLE staff ADD COLUMN password_hash TEXT NOT NULL DEFAULT '$2a$10$defaulthash';
    END IF;
    
    -- Add full_name column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'staff' AND column_name = 'full_name') THEN
        ALTER TABLE staff ADD COLUMN full_name TEXT NOT NULL DEFAULT 'Staff Member';
    END IF;
    
    -- Add email column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'staff' AND column_name = 'email') THEN
        ALTER TABLE staff ADD COLUMN email TEXT;
    END IF;
    
    -- Add role column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'staff' AND column_name = 'role') THEN
        ALTER TABLE staff ADD COLUMN role TEXT DEFAULT 'staff';
    END IF;
    
    -- Add is_active column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'staff' AND column_name = 'is_active') THEN
        ALTER TABLE staff ADD COLUMN is_active BOOLEAN DEFAULT true;
    END IF;
    
    -- Add requires_password_change column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'staff' AND column_name = 'requires_password_change') THEN
        ALTER TABLE staff ADD COLUMN requires_password_change BOOLEAN DEFAULT false;
    END IF;
    
    -- Add failed_login_attempts column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'staff' AND column_name = 'failed_login_attempts') THEN
        ALTER TABLE staff ADD COLUMN failed_login_attempts INTEGER DEFAULT 0;
    END IF;
    
    -- Add session_timeout_minutes column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'staff' AND column_name = 'session_timeout_minutes') THEN
        ALTER TABLE staff ADD COLUMN session_timeout_minutes INTEGER DEFAULT 30;
    END IF;
    
    -- Add created_at column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'staff' AND column_name = 'created_at') THEN
        ALTER TABLE staff ADD COLUMN created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;
    
    -- Add updated_at column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'staff' AND column_name = 'updated_at') THEN
        ALTER TABLE staff ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;
    
    -- Add password_changed_at column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'staff' AND column_name = 'password_changed_at') THEN
        ALTER TABLE staff ADD COLUMN password_changed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
    END IF;
END $$;

-- Update existing records to have proper values
UPDATE staff SET 
  full_name = COALESCE(full_name, username, 'Staff Member'),
  email = COALESCE(email, username || '@bewelllifestylecenters.com'),
  role = COALESCE(role, 'staff'),
  is_active = COALESCE(is_active, true),
  requires_password_change = COALESCE(requires_password_change, false),
  failed_login_attempts = COALESCE(failed_login_attempts, 0),
  session_timeout_minutes = COALESCE(session_timeout_minutes, 30),
  created_at = COALESCE(created_at, NOW()),
  updated_at = COALESCE(updated_at, NOW()),
  password_changed_at = COALESCE(password_changed_at, NOW())
WHERE id IS NOT NULL;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_staff_username ON staff(username);
CREATE INDEX IF NOT EXISTS idx_staff_email ON staff(email);
CREATE INDEX IF NOT EXISTS idx_staff_active ON staff(is_active);
CREATE INDEX IF NOT EXISTS idx_staff_role ON staff(role);
CREATE INDEX IF NOT EXISTS idx_staff_failed_attempts ON staff(failed_login_attempts);

-- Add constraints
ALTER TABLE staff DROP CONSTRAINT IF EXISTS unique_staff_username;
ALTER TABLE staff ADD CONSTRAINT unique_staff_username UNIQUE (username);

-- Enable Row Level Security
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
DROP POLICY IF EXISTS "Allow all operations on staff" ON staff;
CREATE POLICY "Allow all operations on staff" ON staff FOR ALL USING (true);

-- Add helpful comments
COMMENT ON TABLE staff IS 'Staff members with authentication and role management';
COMMENT ON COLUMN staff.username IS 'Unique username for login';
COMMENT ON COLUMN staff.password_hash IS 'Bcrypt hashed password';
COMMENT ON COLUMN staff.full_name IS 'Full display name of staff member';
COMMENT ON COLUMN staff.email IS 'Email address for notifications';
COMMENT ON COLUMN staff.role IS 'Staff role (admin, manager, staff, etc.)';
COMMENT ON COLUMN staff.is_active IS 'Whether the staff account is active';
COMMENT ON COLUMN staff.requires_password_change IS 'Whether user must change password on next login';
COMMENT ON COLUMN staff.failed_login_attempts IS 'Number of consecutive failed login attempts';
COMMENT ON COLUMN staff.session_timeout_minutes IS 'Session timeout in minutes';
COMMENT ON COLUMN staff.password_changed_at IS 'Timestamp of last password change';

-- Show final table structure
SELECT column_name, data_type, is_nullable, column_default 
FROM information_schema.columns 
WHERE table_name = 'staff' 
ORDER BY ordinal_position;