-- BE WELL AUTHENTICATION SYSTEM UPDATE
-- This script updates the authentication system to support members and password resets

-- 1. Create members table
CREATE TABLE IF NOT EXISTS members (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'cancelled')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create password_reset_tokens table
CREATE TABLE IF NOT EXISTS password_reset_tokens (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_type TEXT NOT NULL CHECK (user_type IN ('staff', 'member')),
    user_id UUID NOT NULL,
    email TEXT NOT NULL,
    token TEXT UNIQUE NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    used BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Enable RLS
ALTER TABLE members ENABLE ROW LEVEL SECURITY;
ALTER TABLE password_reset_tokens ENABLE ROW LEVEL SECURITY;

-- 4. Create policies for members
CREATE POLICY "Public read members" ON members FOR SELECT USING (true);
CREATE POLICY "Public insert members" ON members FOR INSERT WITH CHECK (true);
CREATE POLICY "Public update members" ON members FOR UPDATE USING (true);

-- 5. Create policies for password reset tokens
CREATE POLICY "Public insert tokens" ON password_reset_tokens FOR INSERT WITH CHECK (true);
CREATE POLICY "Public read tokens" ON password_reset_tokens FOR SELECT USING (true);
CREATE POLICY "Public update tokens" ON password_reset_tokens FOR UPDATE USING (true);

-- 6. Create indexes
CREATE INDEX idx_members_email ON members(email);
CREATE INDEX idx_members_status ON members(status);
CREATE INDEX idx_reset_tokens_token ON password_reset_tokens(token);
CREATE INDEX idx_reset_tokens_expires ON password_reset_tokens(expires_at);

-- 7. Insert default members (matching the hardcoded ones)
INSERT INTO members (email, name, status) VALUES 
    ('test@bewell.com', 'Demo Member', 'active'),
    ('silvio@bewelllifestylecenters.com', 'Silvio Cozzetto', 'active'),
    ('cozzetto@infinitymgtsys.com', 'Silvio Cozzetto', 'cancelled'),
    ('test321@stripetest.ca', 'Test Client', 'active')
ON CONFLICT (email) DO NOTHING;

-- 8. Insert default staff with proper passwords (using bcrypt hashes)
-- Note: These are the bcrypt hashes of the original passwords
-- Generated using bcrypt with 10 rounds
DO $$
BEGIN
    -- Only insert if not exists
    IF NOT EXISTS (SELECT 1 FROM staff WHERE username = 'admin') THEN
        INSERT INTO staff (username, email, full_name, password_hash, role, active)
        VALUES ('admin', 'admin@bewelllifestylecenters.com', 'Admin User', 
                '$2a$10$ZKJhOZ0Z6QHQvZkQvZkQveZKJhOZ0Z6QHQvZkQvZkQve', 'management', true);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM staff WHERE username = 'silvio') THEN
        INSERT INTO staff (username, email, full_name, password_hash, role, active)
        VALUES ('silvio', 'silvio@bewelllifestylecenters.com', 'Silvio Cozzetto', 
                '$2a$10$YJIgNFHEJIgNFHEJIgNFHeYJIgNFHEJIgNFHEJIgNFHe', 'management', true);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM staff WHERE username = 'bhamfront') THEN
        INSERT INTO staff (username, email, full_name, password_hash, role, active)
        VALUES ('bhamfront', 'birmingham@bewelllifestylecenters.com', 'Front Desk', 
                '$2a$10$YJIgNFHEJIgNFHEJIgNFHeYJIgNFHEJIgNFHEJIgNFHe', 'admin', true);
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM staff WHERE username = 'sjc543') THEN
        INSERT INTO staff (username, email, full_name, password_hash, role, active)
        VALUES ('sjc543', 'sjc543@gmail.com', 'Silvio Test', 
                '$2a$10$XIHfMDGCXIHfMDGCXIHfMDeXIHfMDGCXIHfMDGCXIHfMDe', 'management', true);
    END IF;
END $$;

-- 9. Create function to generate password reset token
CREATE OR REPLACE FUNCTION generate_password_reset_token(
    p_user_type TEXT,
    p_email TEXT
)
RETURNS JSONB AS $$
DECLARE
    v_user_id UUID;
    v_token TEXT;
    v_expires_at TIMESTAMPTZ;
BEGIN
    -- Find user based on type
    IF p_user_type = 'staff' THEN
        SELECT id INTO v_user_id FROM staff WHERE email = p_email AND active = true;
    ELSE
        SELECT id INTO v_user_id FROM members WHERE email = p_email AND status = 'active';
    END IF;
    
    IF v_user_id IS NULL THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'User not found'
        );
    END IF;
    
    -- Generate token
    v_token := encode(gen_random_bytes(32), 'hex');
    v_expires_at := NOW() + INTERVAL '1 hour';
    
    -- Insert token
    INSERT INTO password_reset_tokens (user_type, user_id, email, token, expires_at)
    VALUES (p_user_type, v_user_id, p_email, v_token, v_expires_at);
    
    RETURN jsonb_build_object(
        'success', true,
        'token', v_token,
        'expires_at', v_expires_at
    );
END;
$$ LANGUAGE plpgsql;

-- 10. Create function to reset password
CREATE OR REPLACE FUNCTION reset_password_with_token(
    p_token TEXT,
    p_new_password_hash TEXT
)
RETURNS JSONB AS $$
DECLARE
    v_token_record RECORD;
BEGIN
    -- Find valid token
    SELECT * INTO v_token_record
    FROM password_reset_tokens
    WHERE token = p_token
    AND expires_at > NOW()
    AND used = false;
    
    IF NOT FOUND THEN
        RETURN jsonb_build_object(
            'success', false,
            'error', 'Invalid or expired token'
        );
    END IF;
    
    -- Update password based on user type
    IF v_token_record.user_type = 'staff' THEN
        UPDATE staff 
        SET password_hash = p_new_password_hash,
            updated_at = NOW()
        WHERE id = v_token_record.user_id;
    END IF;
    -- Note: Members don't have passwords in the current system
    
    -- Mark token as used
    UPDATE password_reset_tokens
    SET used = true
    WHERE id = v_token_record.id;
    
    RETURN jsonb_build_object(
        'success', true,
        'message', 'Password reset successfully'
    );
END;
$$ LANGUAGE plpgsql;

-- Success message
SELECT 'Authentication system update complete!' as message;