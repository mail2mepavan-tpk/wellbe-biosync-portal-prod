-- Create unified staff table for production
-- This replaces multiple staff management systems with one unified approach

DROP TABLE IF EXISTS staff_unified CASCADE;

CREATE TABLE staff_unified (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    
    -- Role flags (only one should be true per staff member)
    is_practitioner BOOLEAN DEFAULT false,
    is_admin BOOLEAN DEFAULT false,
    is_manager BOOLEAN DEFAULT false,
    is_front_desk BOOLEAN DEFAULT false,
    
    -- Practitioner details
    specialization TEXT,
    locations TEXT[] DEFAULT '{}',
    
    -- System fields
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_staff_unified_email ON staff_unified(email);
CREATE INDEX idx_staff_unified_username ON staff_unified(username);
CREATE INDEX idx_staff_unified_active ON staff_unified(is_active);
CREATE INDEX idx_staff_unified_practitioner ON staff_unified(is_practitioner);
CREATE INDEX idx_staff_unified_locations ON staff_unified USING GIN(locations);

-- Insert existing staff data from auth-system.js hardcoded users
INSERT INTO staff_unified (
    first_name, last_name, email, username, password_hash,
    is_practitioner, is_admin, is_manager, is_front_desk,
    specialization, locations, is_active
) VALUES 
    -- Carl Bailey - Practitioner
    ('Carl', 'Bailey', 'cbailey@bewelllifestylecenters.com', 'cbailey', 
     encode(digest('Carl123', 'sha256'), 'hex'),
     true, false, false, false,
     'Chiropractic', ARRAY['Birmingham', 'Berkley'], true),
     
    -- Rachel Moss - Front Desk
    ('Rachel', 'Moss', 'rmoss@bewelllifestylecenters.com', 'rmoss',
     encode(digest('Rachel123', 'sha256'), 'hex'),
     false, false, false, true,
     NULL, ARRAY['Birmingham'], true),
     
    -- Gaby Mazur - Admin
    ('Gaby', 'Mazur', 'gaby@bewelllifestylecenters.com', 'gabymazur',
     encode(digest('$Be7926570!', 'sha256'), 'hex'),
     false, true, false, false,
     NULL, ARRAY['Birmingham', 'Berkley'], true),
     
    -- Silvio Cozzetto - Admin/Manager
    ('Silvio', 'Cozzetto', 'silvio@bewelllifestylecenters.com', 'silvio',
     encode(digest('$Be7926570', 'sha256'), 'hex'),
     false, true, true, false,
     NULL, ARRAY['Birmingham', 'Berkley', 'UWM'], true),
     
    -- Admin User - Management
    ('Admin', 'User', 'admin@bewelllifestylecenters.com', 'admin',
     encode(digest('750Shelby', 'sha256'), 'hex'),
     false, true, true, false,
     NULL, ARRAY['Birmingham', 'Berkley', 'UWM'], true),
     
    -- Birmingham Front Desk
    ('Birmingham', 'Front Desk', 'bhamfront@bewelllifestylecenters.com', 'bhamfront',
     encode(digest('$Be7926570', 'sha256'), 'hex'),
     false, true, false, false,
     NULL, ARRAY['Birmingham'], true),
     
    -- SCozzetto alternate
    ('Silvio', 'Cozzetto Alt', 'scozzetto@bewelllifestylecenters.com', 'scozzetto',
     encode(digest('$Silco6$7', 'sha256'), 'hex'),
     false, true, false, false,
     NULL, ARRAY['Birmingham', 'Berkley', 'UWM'], true);

-- Add any existing practitioners from staff table if they exist
INSERT INTO staff_unified (
    first_name, last_name, email, username, password_hash,
    is_practitioner, is_admin, is_manager, is_front_desk,
    specialization, locations, is_active
)
SELECT 
    COALESCE(first_name, split_part(full_name, ' ', 1), 'Unknown') as first_name,
    COALESCE(last_name, split_part(full_name, ' ', 2), '') as last_name,
    COALESCE(email, username || '@bewelllifestylecenters.com') as email,
    username,
    COALESCE(password_hash, encode(digest('temppass123', 'sha256'), 'hex')) as password_hash,
    CASE WHEN specialization IS NOT NULL AND specialization != '' THEN true ELSE false END as is_practitioner,
    CASE WHEN role = 'admin' THEN true ELSE false END as is_admin,
    CASE WHEN role = 'manager' THEN true ELSE false END as is_manager,
    CASE WHEN role = 'front_desk' THEN true ELSE false END as is_front_desk,
    specialization,
    COALESCE(locations, ARRAY['Birmingham', 'Berkley', 'UWM']) as locations,
    COALESCE(is_active, true) as is_active
FROM staff 
WHERE username NOT IN (
    SELECT username FROM staff_unified
)
ON CONFLICT (username) DO NOTHING;

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_staff_unified_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER staff_unified_update_timestamp
    BEFORE UPDATE ON staff_unified
    FOR EACH ROW
    EXECUTE FUNCTION update_staff_unified_timestamp();

-- Add RLS policies for security
ALTER TABLE staff_unified ENABLE ROW LEVEL SECURITY;

-- Policy: Authenticated users can view all staff
CREATE POLICY "Staff can view all staff members" ON staff_unified
    FOR SELECT USING (true);

-- Policy: Only admins can insert/update/delete
CREATE POLICY "Only admins can modify staff" ON staff_unified
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM staff_unified 
            WHERE username = current_setting('app.current_user', true) 
            AND is_admin = true
        )
    );

-- Grant permissions
GRANT ALL ON staff_unified TO authenticated;
GRANT USAGE ON SEQUENCE staff_unified_id_seq TO authenticated;

COMMENT ON TABLE staff_unified IS 'Unified staff management table replacing multiple staff systems';
COMMENT ON COLUMN staff_unified.is_practitioner IS 'Shows in booking system provider dropdown';
COMMENT ON COLUMN staff_unified.is_admin IS 'Full system access, can manage other staff';
COMMENT ON COLUMN staff_unified.is_manager IS 'Staff oversight, reports, scheduling';
COMMENT ON COLUMN staff_unified.is_front_desk IS 'Patient check-in, basic scheduling';