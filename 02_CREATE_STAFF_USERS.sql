-- ==========================================
-- 02_CREATE_STAFF_USERS.sql
-- Create staff access control table and user management
-- ==========================================

-- Safety check: This script is safe to run multiple times
BEGIN;

-- ==========================================
-- STEP 1: Create staff tables if not exists
-- ==========================================

-- Main staff table
CREATE TABLE IF NOT EXISTS public.staff (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    email text UNIQUE NOT NULL,
    full_name text NOT NULL,
    role text NOT NULL CHECK (role IN ('admin', 'doctor', 'clinical', 'front_desk')),
    location text CHECK (location IN ('Birmingham', 'Berkley', 'UWM', 'All')),
    password_hash text NOT NULL,
    is_active boolean DEFAULT true,
    requires_password_change boolean DEFAULT true,
    last_login_at timestamptz,
    failed_login_attempts integer DEFAULT 0,
    locked_until timestamptz,
    created_at timestamptz DEFAULT now(),
    updated_at timestamptz DEFAULT now(),
    created_by text,
    updated_by text,
    
    -- Security fields
    mfa_enabled boolean DEFAULT false,
    mfa_secret text,
    password_changed_at timestamptz DEFAULT now(),
    session_timeout_minutes integer DEFAULT 30,
    allowed_ip_addresses text[], -- Optional IP whitelist
    
    -- Additional metadata
    employee_id text,
    department text,
    phone text,
    emergency_contact jsonb
);

-- Staff locations (for multi-location access)
CREATE TABLE IF NOT EXISTS public.staff_locations (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    staff_id uuid NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
    location text NOT NULL CHECK (location IN ('Birmingham', 'Berkley', 'UWM')),
    is_primary boolean DEFAULT false,
    created_at timestamptz DEFAULT now(),
    created_by text,
    UNIQUE(staff_id, location)
);

-- Staff permissions (granular permissions)
CREATE TABLE IF NOT EXISTS public.staff_permissions (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    staff_id uuid NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
    permission_name text NOT NULL,
    permission_scope text, -- e.g., 'read', 'write', 'delete'
    resource_type text, -- e.g., 'patients', 'reports', 'billing'
    granted_at timestamptz DEFAULT now(),
    granted_by text,
    expires_at timestamptz,
    UNIQUE(staff_id, permission_name)
);

-- Staff sessions (track active sessions)
CREATE TABLE IF NOT EXISTS public.staff_sessions (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    staff_id uuid NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
    session_token text UNIQUE NOT NULL,
    ip_address inet,
    user_agent text,
    started_at timestamptz DEFAULT now(),
    last_activity_at timestamptz DEFAULT now(),
    expires_at timestamptz NOT NULL,
    is_active boolean DEFAULT true
);

-- Password history (prevent reuse)
CREATE TABLE IF NOT EXISTS public.staff_password_history (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    staff_id uuid NOT NULL REFERENCES public.staff(id) ON DELETE CASCADE,
    password_hash text NOT NULL,
    created_at timestamptz DEFAULT now()
);

-- ==========================================
-- STEP 2: Create indexes for performance
-- ==========================================

CREATE INDEX IF NOT EXISTS idx_staff_email ON public.staff(lower(email));
CREATE INDEX IF NOT EXISTS idx_staff_role ON public.staff(role);
CREATE INDEX IF NOT EXISTS idx_staff_location ON public.staff(location);
CREATE INDEX IF NOT EXISTS idx_staff_active ON public.staff(is_active);
CREATE INDEX IF NOT EXISTS idx_staff_locations_staff ON public.staff_locations(staff_id);
CREATE INDEX IF NOT EXISTS idx_staff_permissions_staff ON public.staff_permissions(staff_id);
CREATE INDEX IF NOT EXISTS idx_staff_sessions_staff ON public.staff_sessions(staff_id);
CREATE INDEX IF NOT EXISTS idx_staff_sessions_token ON public.staff_sessions(session_token);
CREATE INDEX IF NOT EXISTS idx_staff_sessions_active ON public.staff_sessions(is_active, expires_at);

-- ==========================================
-- STEP 3: Enable RLS on staff tables
-- ==========================================

ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_password_history ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- STEP 4: Create initial staff policies
-- ==========================================

-- Staff table policies (admins can manage all, others can view themselves)
DROP POLICY IF EXISTS staff_select ON public.staff;
CREATE POLICY staff_select ON public.staff
    FOR SELECT TO authenticated
    USING (
        auth.uid()::text = id::text 
        OR EXISTS (
            SELECT 1 FROM public.staff s 
            WHERE s.id = auth.uid() 
            AND s.role = 'admin' 
            AND s.is_active = true
        )
    );

DROP POLICY IF EXISTS staff_insert ON public.staff;
CREATE POLICY staff_insert ON public.staff
    FOR INSERT TO authenticated
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.staff s 
            WHERE s.id = auth.uid() 
            AND s.role = 'admin' 
            AND s.is_active = true
        )
    );

DROP POLICY IF EXISTS staff_update ON public.staff;
CREATE POLICY staff_update ON public.staff
    FOR UPDATE TO authenticated
    USING (
        auth.uid()::text = id::text 
        OR EXISTS (
            SELECT 1 FROM public.staff s 
            WHERE s.id = auth.uid() 
            AND s.role = 'admin' 
            AND s.is_active = true
        )
    )
    WITH CHECK (
        auth.uid()::text = id::text 
        OR EXISTS (
            SELECT 1 FROM public.staff s 
            WHERE s.id = auth.uid() 
            AND s.role = 'admin' 
            AND s.is_active = true
        )
    );

-- ==========================================
-- STEP 5: Create helper functions
-- ==========================================

-- Function to safely create a staff user
CREATE OR REPLACE FUNCTION create_staff_user(
    p_email text,
    p_full_name text,
    p_role text,
    p_location text,
    p_password text,
    p_created_by text DEFAULT 'System'
) RETURNS uuid AS $$
DECLARE
    v_staff_id uuid;
    v_password_hash text;
BEGIN
    -- Validate inputs
    IF p_email IS NULL OR p_email = '' THEN
        RAISE EXCEPTION 'Email is required';
    END IF;
    
    IF p_role NOT IN ('admin', 'doctor', 'clinical', 'front_desk') THEN
        RAISE EXCEPTION 'Invalid role: %', p_role;
    END IF;
    
    IF p_location NOT IN ('Birmingham', 'Berkley', 'UWM', 'All') THEN
        RAISE EXCEPTION 'Invalid location: %', p_location;
    END IF;
    
    -- Generate password hash (using crypt with bcrypt)
    v_password_hash := crypt(p_password, gen_salt('bf', 10));
    
    -- Create staff user
    INSERT INTO public.staff (
        email, full_name, role, location, password_hash, 
        created_by, updated_by
    ) VALUES (
        lower(p_email), p_full_name, p_role, p_location, v_password_hash,
        p_created_by, p_created_by
    ) RETURNING id INTO v_staff_id;
    
    -- Add to password history
    INSERT INTO public.staff_password_history (staff_id, password_hash)
    VALUES (v_staff_id, v_password_hash);
    
    -- If location is specific (not 'All'), add to staff_locations
    IF p_location != 'All' THEN
        INSERT INTO public.staff_locations (staff_id, location, is_primary, created_by)
        VALUES (v_staff_id, p_location, true, p_created_by);
    ELSE
        -- Add all locations for 'All' location staff
        INSERT INTO public.staff_locations (staff_id, location, is_primary, created_by)
        VALUES 
            (v_staff_id, 'Birmingham', true, p_created_by),
            (v_staff_id, 'Berkley', false, p_created_by),
            (v_staff_id, 'UWM', false, p_created_by);
    END IF;
    
    -- Log the creation
    INSERT INTO public.audit_log (actor, action, table_name, row_pk, after_data)
    VALUES (
        p_created_by, 
        'CREATE_STAFF_USER', 
        'staff', 
        v_staff_id::text,
        jsonb_build_object(
            'email', p_email,
            'role', p_role,
            'location', p_location
        )
    );
    
    RETURN v_staff_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to authenticate staff
CREATE OR REPLACE FUNCTION authenticate_staff(
    p_email text,
    p_password text
) RETURNS jsonb AS $$
DECLARE
    v_staff record;
    v_result jsonb;
BEGIN
    -- Get staff record
    SELECT * INTO v_staff
    FROM public.staff
    WHERE lower(email) = lower(p_email)
    AND is_active = true;
    
    -- Check if user exists
    IF v_staff.id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Invalid credentials');
    END IF;
    
    -- Check if account is locked
    IF v_staff.locked_until IS NOT NULL AND v_staff.locked_until > now() THEN
        RETURN jsonb_build_object('success', false, 'error', 'Account locked until ' || v_staff.locked_until);
    END IF;
    
    -- Verify password
    IF NOT (v_staff.password_hash = crypt(p_password, v_staff.password_hash)) THEN
        -- Increment failed attempts
        UPDATE public.staff
        SET failed_login_attempts = failed_login_attempts + 1,
            locked_until = CASE 
                WHEN failed_login_attempts >= 4 THEN now() + interval '30 minutes'
                ELSE NULL
            END
        WHERE id = v_staff.id;
        
        RETURN jsonb_build_object('success', false, 'error', 'Invalid credentials');
    END IF;
    
    -- Success - reset failed attempts and update last login
    UPDATE public.staff
    SET failed_login_attempts = 0,
        locked_until = NULL,
        last_login_at = now()
    WHERE id = v_staff.id;
    
    -- Create session
    INSERT INTO public.staff_sessions (
        staff_id, 
        session_token, 
        expires_at
    ) VALUES (
        v_staff.id,
        encode(gen_random_bytes(32), 'hex'),
        now() + (v_staff.session_timeout_minutes || ' minutes')::interval
    );
    
    -- Return success with user data
    v_result := jsonb_build_object(
        'success', true,
        'user', jsonb_build_object(
            'id', v_staff.id,
            'email', v_staff.email,
            'full_name', v_staff.full_name,
            'role', v_staff.role,
            'location', v_staff.location,
            'requires_password_change', v_staff.requires_password_change,
            'session_timeout_minutes', v_staff.session_timeout_minutes
        )
    );
    
    -- Log successful login
    INSERT INTO public.audit_log (actor, action, table_name, row_pk, after_data)
    VALUES (v_staff.email, 'LOGIN', 'staff', v_staff.id::text, v_result);
    
    RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==========================================
-- STEP 6: Create initial admin user (if none exists)
-- ==========================================

DO $$
BEGIN
    -- Only create if no admin exists
    IF NOT EXISTS (SELECT 1 FROM public.staff WHERE role = 'admin') THEN
        PERFORM create_staff_user(
            'admin@bewelllifestylecenters.com',
            'System Administrator',
            'admin',
            'All',
            'ChangeMe123!', -- MUST be changed immediately
            'Initial Setup'
        );
        
        RAISE NOTICE 'Initial admin user created. Email: admin@bewelllifestylecenters.com, Password: ChangeMe123! (CHANGE IMMEDIATELY)';
    END IF;
END $$;

-- ==========================================
-- STEP 7: Grant permissions
-- ==========================================

GRANT ALL ON public.staff TO authenticated;
GRANT ALL ON public.staff_locations TO authenticated;
GRANT ALL ON public.staff_permissions TO authenticated;
GRANT ALL ON public.staff_sessions TO authenticated;
GRANT ALL ON public.staff_password_history TO authenticated;

GRANT EXECUTE ON FUNCTION create_staff_user TO authenticated;
GRANT EXECUTE ON FUNCTION authenticate_staff TO authenticated;

COMMIT;

-- ==========================================
-- POST-DEPLOYMENT INSTRUCTIONS
-- ==========================================

/*
1. Change the default admin password immediately:
   UPDATE public.staff 
   SET password_hash = crypt('YourNewSecurePassword', gen_salt('bf', 10)),
       requires_password_change = false,
       password_changed_at = now()
   WHERE email = 'admin@bewelllifestylecenters.com';

2. Create additional staff users:
   SELECT create_staff_user('doctor@bewell.com', 'Dr. Smith', 'doctor', 'Birmingham', 'SecurePassword123!');
   SELECT create_staff_user('nurse@bewell.com', 'Jane Doe', 'clinical', 'Berkley', 'SecurePassword123!');
   SELECT create_staff_user('frontdesk@bewell.com', 'John Doe', 'front_desk', 'UWM', 'SecurePassword123!');

3. View all staff:
   SELECT id, email, full_name, role, location, is_active, last_login_at
   FROM public.staff
   ORDER BY role, full_name;

4. Test authentication:
   SELECT authenticate_staff('admin@bewelllifestylecenters.com', 'YourNewPassword');
*/