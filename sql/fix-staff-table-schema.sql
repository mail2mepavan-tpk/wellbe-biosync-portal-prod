-- Fix Staff Table Schema for Be Well LifeStyle Centers
-- Add missing columns for staff management system
-- Created: October 14, 2025

-- Add missing columns to staff table
ALTER TABLE staff 
ADD COLUMN IF NOT EXISTS failed_login_attempts INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS requires_password_change BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS session_timeout_minutes INTEGER DEFAULT 30,
ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();

-- Update existing records to have default values for new columns
UPDATE staff SET 
  failed_login_attempts = 0 
WHERE failed_login_attempts IS NULL;

UPDATE staff SET 
  requires_password_change = false 
WHERE requires_password_change IS NULL;

UPDATE staff SET 
  session_timeout_minutes = 30 
WHERE session_timeout_minutes IS NULL;

UPDATE staff SET 
  password_changed_at = NOW() 
WHERE password_changed_at IS NULL;

UPDATE staff SET 
  is_active = true 
WHERE is_active IS NULL;

UPDATE staff SET 
  created_at = NOW() 
WHERE created_at IS NULL;

UPDATE staff SET 
  updated_at = NOW() 
WHERE updated_at IS NULL;

-- Add helpful comments
COMMENT ON COLUMN staff.failed_login_attempts IS 'Number of consecutive failed login attempts';
COMMENT ON COLUMN staff.requires_password_change IS 'Whether user must change password on next login';
COMMENT ON COLUMN staff.session_timeout_minutes IS 'Session timeout in minutes';
COMMENT ON COLUMN staff.password_changed_at IS 'Timestamp of last password change';
COMMENT ON COLUMN staff.is_active IS 'Whether the staff account is active';

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_staff_active ON staff(is_active);
CREATE INDEX IF NOT EXISTS idx_staff_failed_attempts ON staff(failed_login_attempts);
CREATE INDEX IF NOT EXISTS idx_staff_username ON staff(username);

-- Ensure username is unique
ALTER TABLE staff ADD CONSTRAINT unique_staff_username UNIQUE (username);

-- Show current table structure
SELECT column_name, data_type, is_nullable, column_default 
FROM information_schema.columns 
WHERE table_name = 'staff' 
ORDER BY ordinal_position;