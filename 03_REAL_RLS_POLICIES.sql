-- ==========================================
-- 03_REAL_RLS_POLICIES.sql
-- Implement proper Row Level Security policies
-- Replace temporary policies with role-based access control
-- ==========================================

-- Safety check: This script is safe to run multiple times
BEGIN;

-- ==========================================
-- STEP 1: Create role checking functions
-- ==========================================

-- Drop existing functions to recreate with proper definitions
DROP FUNCTION IF EXISTS is_admin() CASCADE;
DROP FUNCTION IF EXISTS is_doctor() CASCADE;
DROP FUNCTION IF EXISTS is_clinical() CASCADE;
DROP FUNCTION IF EXISTS is_front_desk() CASCADE;
DROP FUNCTION IF EXISTS get_user_role() CASCADE;
DROP FUNCTION IF EXISTS get_user_location() CASCADE;
DROP FUNCTION IF EXISTS get_user_locations() CASCADE;
DROP FUNCTION IF EXISTS jwt_location() CASCADE;

-- Get current user's role from JWT or staff table
CREATE OR REPLACE FUNCTION get_user_role() 
RETURNS text 
LANGUAGE sql 
STABLE
SECURITY DEFINER
AS $$
    SELECT COALESCE(
        -- First try JWT claim
        current_setting('request.jwt.claims', true)::jsonb->>'role',
        -- Then check staff table
        (SELECT role FROM public.staff WHERE id = auth.uid() AND is_active = true),
        -- Default to none
        'none'
    );
$$;

-- Get current user's primary location
CREATE OR REPLACE FUNCTION get_user_location() 
RETURNS text 
LANGUAGE sql 
STABLE
SECURITY DEFINER
AS $$
    SELECT COALESCE(
        -- First try JWT claim
        current_setting('request.jwt.claims', true)::jsonb->>'location',
        -- Then check staff table
        (SELECT location FROM public.staff WHERE id = auth.uid() AND is_active = true),
        -- Default to none
        'none'
    );
$$;

-- Get all user locations (for multi-location staff)
CREATE OR REPLACE FUNCTION get_user_locations() 
RETURNS text[] 
LANGUAGE sql 
STABLE
SECURITY DEFINER
AS $$
    SELECT COALESCE(
        ARRAY(
            SELECT location 
            FROM public.staff_locations 
            WHERE staff_id = auth.uid()
        ),
        CASE 
            WHEN (SELECT location FROM public.staff WHERE id = auth.uid()) = 'All' 
            THEN ARRAY['Birmingham', 'Berkley', 'UWM']
            ELSE ARRAY[(SELECT location FROM public.staff WHERE id = auth.uid())]
        END,
        ARRAY[]::text[]
    );
$$;

-- Role checking functions
CREATE OR REPLACE FUNCTION is_admin() 
RETURNS boolean 
LANGUAGE sql 
STABLE
AS $$ SELECT get_user_role() = 'admin' $$;

CREATE OR REPLACE FUNCTION is_doctor() 
RETURNS boolean 
LANGUAGE sql 
STABLE
AS $$ SELECT get_user_role() = 'doctor' $$;

CREATE OR REPLACE FUNCTION is_clinical() 
RETURNS boolean 
LANGUAGE sql 
STABLE
AS $$ SELECT get_user_role() = 'clinical' $$;

CREATE OR REPLACE FUNCTION is_front_desk() 
RETURNS boolean 
LANGUAGE sql 
STABLE
AS $$ SELECT get_user_role() = 'front_desk' $$;

-- ==========================================
-- STEP 2: Drop all temporary policies
-- ==========================================

DO $$
DECLARE
    r RECORD;
BEGIN
    -- Drop all policies starting with 'temp_'
    FOR r IN 
        SELECT schemaname, tablename, policyname 
        FROM pg_policies 
        WHERE policyname LIKE 'temp_%'
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', 
                      r.policyname, r.schemaname, r.tablename);
    END LOOP;
END $$;

-- ==========================================
-- STEP 3: Master Patients Table Policies
-- ==========================================

-- Drop existing policies
DROP POLICY IF EXISTS master_patients_select ON public.master_patients;
DROP POLICY IF EXISTS master_patients_insert ON public.master_patients;
DROP POLICY IF EXISTS master_patients_update ON public.master_patients;
DROP POLICY IF EXISTS master_patients_delete ON public.master_patients;
DROP POLICY IF EXISTS master_patients_modify ON public.master_patients;

-- SELECT: Admin/Doctor/Clinical see all, Front Desk sees only their location
CREATE POLICY master_patients_select ON public.master_patients
    FOR SELECT TO authenticated
    USING (
        is_admin() OR is_doctor() OR is_clinical()
        OR (
            is_front_desk() 
            AND (
                first_visit_location = ANY(get_user_locations())
                OR first_visit_location IS NULL
            )
        )
    );

-- INSERT: Admin/Doctor/Clinical can create
CREATE POLICY master_patients_insert ON public.master_patients
    FOR INSERT TO authenticated
    WITH CHECK (
        is_admin() OR is_doctor() OR is_clinical()
    );

-- UPDATE: Admin/Doctor/Clinical can update all, Front Desk can update their location
CREATE POLICY master_patients_update ON public.master_patients
    FOR UPDATE TO authenticated
    USING (
        is_admin() OR is_doctor() OR is_clinical()
        OR (
            is_front_desk() 
            AND (
                first_visit_location = ANY(get_user_locations())
                OR first_visit_location IS NULL
            )
        )
    )
    WITH CHECK (
        is_admin() OR is_doctor() OR is_clinical()
        OR (
            is_front_desk() 
            AND (
                first_visit_location = ANY(get_user_locations())
                OR first_visit_location IS NULL
            )
        )
    );

-- DELETE: Only Admin
CREATE POLICY master_patients_delete ON public.master_patients
    FOR DELETE TO authenticated
    USING (is_admin());

-- ==========================================
-- STEP 4: Patient Notes Policies
-- ==========================================

DROP POLICY IF EXISTS notes_select ON public.master_patient_notes;
DROP POLICY IF EXISTS notes_write ON public.master_patient_notes;
DROP POLICY IF EXISTS notes_insert ON public.master_patient_notes;
DROP POLICY IF EXISTS notes_update ON public.master_patient_notes;
DROP POLICY IF EXISTS notes_delete ON public.master_patient_notes;

-- SELECT: Private notes only for Admin, others based on patient access
CREATE POLICY notes_select ON public.master_patient_notes
    FOR SELECT TO authenticated
    USING (
        (is_admin() OR is_doctor() OR is_clinical())
        OR (
            is_front_desk() 
            AND NOT is_private
            AND EXISTS (
                SELECT 1 FROM public.master_patients mp
                WHERE mp.id = master_patient_notes.patient_id
                AND mp.first_visit_location = ANY(get_user_locations())
            )
        )
    );

-- INSERT: Admin/Doctor/Clinical
CREATE POLICY notes_insert ON public.master_patient_notes
    FOR INSERT TO authenticated
    WITH CHECK (
        is_admin() OR is_doctor() OR is_clinical()
    );

-- UPDATE: Only by creator or Admin
CREATE POLICY notes_update ON public.master_patient_notes
    FOR UPDATE TO authenticated
    USING (
        is_admin() 
        OR (created_by = auth.uid()::text AND (is_doctor() OR is_clinical()))
    )
    WITH CHECK (
        is_admin() 
        OR (created_by = auth.uid()::text AND (is_doctor() OR is_clinical()))
    );

-- DELETE: Only Admin
CREATE POLICY notes_delete ON public.master_patient_notes
    FOR DELETE TO authenticated
    USING (is_admin());

-- ==========================================
-- STEP 5: Patient Services Policies
-- ==========================================

DROP POLICY IF EXISTS services_select ON public.master_patient_services;
DROP POLICY IF EXISTS services_write ON public.master_patient_services;
DROP POLICY IF EXISTS services_insert ON public.master_patient_services;
DROP POLICY IF EXISTS services_update ON public.master_patient_services;
DROP POLICY IF EXISTS services_delete ON public.master_patient_services;

-- SELECT: All authenticated staff
CREATE POLICY services_select ON public.master_patient_services
    FOR SELECT TO authenticated
    USING (
        is_admin() OR is_doctor() OR is_clinical()
        OR (
            is_front_desk()
            AND EXISTS (
                SELECT 1 FROM public.master_patients mp
                WHERE mp.id = master_patient_services.patient_id
                AND mp.first_visit_location = ANY(get_user_locations())
            )
        )
    );

-- INSERT/UPDATE: Admin/Doctor/Clinical
CREATE POLICY services_insert ON public.master_patient_services
    FOR INSERT TO authenticated
    WITH CHECK (is_admin() OR is_doctor() OR is_clinical());

CREATE POLICY services_update ON public.master_patient_services
    FOR UPDATE TO authenticated
    USING (is_admin() OR is_doctor() OR is_clinical())
    WITH CHECK (is_admin() OR is_doctor() OR is_clinical());

-- DELETE: Only Admin
CREATE POLICY services_delete ON public.master_patient_services
    FOR DELETE TO authenticated
    USING (is_admin());

-- ==========================================
-- STEP 6: Patient Uploads Policies
-- ==========================================

DROP POLICY IF EXISTS uploads_select ON public.master_patient_uploads;
DROP POLICY IF EXISTS uploads_write ON public.master_patient_uploads;
DROP POLICY IF EXISTS uploads_insert ON public.master_patient_uploads;
DROP POLICY IF EXISTS uploads_update ON public.master_patient_uploads;
DROP POLICY IF EXISTS uploads_delete ON public.master_patient_uploads;

-- SELECT: Based on patient access
CREATE POLICY uploads_select ON public.master_patient_uploads
    FOR SELECT TO authenticated
    USING (
        is_admin() OR is_doctor() OR is_clinical()
        OR (
            is_front_desk()
            AND EXISTS (
                SELECT 1 FROM public.master_patients mp
                WHERE mp.id = master_patient_uploads.patient_id
                AND mp.first_visit_location = ANY(get_user_locations())
            )
        )
    );

-- INSERT: Admin/Doctor/Clinical
CREATE POLICY uploads_insert ON public.master_patient_uploads
    FOR INSERT TO authenticated
    WITH CHECK (is_admin() OR is_doctor() OR is_clinical());

-- UPDATE: Only by uploader or Admin
CREATE POLICY uploads_update ON public.master_patient_uploads
    FOR UPDATE TO authenticated
    USING (
        is_admin() 
        OR (uploaded_by = auth.uid()::text)
    )
    WITH CHECK (
        is_admin() 
        OR (uploaded_by = auth.uid()::text)
    );

-- DELETE: Only Admin
CREATE POLICY uploads_delete ON public.master_patient_uploads
    FOR DELETE TO authenticated
    USING (is_admin());

-- ==========================================
-- STEP 7: BioSync Reports Policies
-- ==========================================

DROP POLICY IF EXISTS biosync_select ON public.biosync_reports;
DROP POLICY IF EXISTS biosync_insert ON public.biosync_reports;
DROP POLICY IF EXISTS biosync_update ON public.biosync_reports;
DROP POLICY IF EXISTS biosync_delete ON public.biosync_reports;

-- SELECT: Based on linked patient or direct location
CREATE POLICY biosync_select ON public.biosync_reports
    FOR SELECT TO authenticated
    USING (
        is_admin() OR is_doctor() OR is_clinical()
        OR (
            is_front_desk()
            AND (
                preferred_location = ANY(get_user_locations())
                OR EXISTS (
                    SELECT 1 FROM public.master_patients mp
                    WHERE mp.id = biosync_reports.master_patient_id
                    AND mp.first_visit_location = ANY(get_user_locations())
                )
            )
        )
    );

-- INSERT: Admin/Doctor/Clinical/Service Role
CREATE POLICY biosync_insert ON public.biosync_reports
    FOR INSERT TO authenticated
    WITH CHECK (
        is_admin() OR is_doctor() OR is_clinical()
        OR current_user = 'service_role'
    );

-- UPDATE: Admin/Doctor/Clinical
CREATE POLICY biosync_update ON public.biosync_reports
    FOR UPDATE TO authenticated
    USING (is_admin() OR is_doctor() OR is_clinical())
    WITH CHECK (is_admin() OR is_doctor() OR is_clinical());

-- DELETE: Nobody (BioSync reports are immutable)
CREATE POLICY biosync_delete ON public.biosync_reports
    FOR DELETE TO authenticated
    USING (false);

-- ==========================================
-- STEP 8: Audit Log Policies
-- ==========================================

DROP POLICY IF EXISTS audit_select ON public.audit_log;
DROP POLICY IF EXISTS audit_insert ON public.audit_log;

-- SELECT: Admin and Doctor only
CREATE POLICY audit_select ON public.audit_log
    FOR SELECT TO authenticated
    USING (is_admin() OR is_doctor());

-- INSERT: All authenticated (for logging)
CREATE POLICY audit_insert ON public.audit_log
    FOR INSERT TO authenticated
    WITH CHECK (true);

-- No UPDATE or DELETE allowed on audit log

-- ==========================================
-- STEP 9: Storage Policies
-- ==========================================

DROP POLICY IF EXISTS obj_select ON storage.objects;
DROP POLICY IF EXISTS obj_insert ON storage.objects;
DROP POLICY IF EXISTS obj_update ON storage.objects;
DROP POLICY IF EXISTS obj_delete ON storage.objects;

-- SELECT: All authenticated staff for patient files
CREATE POLICY obj_select ON storage.objects
    FOR SELECT TO authenticated
    USING (
        bucket_id = 'patient-files'
        AND (is_admin() OR is_doctor() OR is_clinical() OR is_front_desk())
    );

-- INSERT: Admin/Doctor/Clinical
CREATE POLICY obj_insert ON storage.objects
    FOR INSERT TO authenticated
    WITH CHECK (
        bucket_id = 'patient-files'
        AND (is_admin() OR is_doctor() OR is_clinical())
    );

-- UPDATE: Admin only
CREATE POLICY obj_update ON storage.objects
    FOR UPDATE TO authenticated
    USING (bucket_id = 'patient-files' AND is_admin())
    WITH CHECK (bucket_id = 'patient-files' AND is_admin());

-- DELETE: Admin only
CREATE POLICY obj_delete ON storage.objects
    FOR DELETE TO authenticated
    USING (bucket_id = 'patient-files' AND is_admin());

-- ==========================================
-- STEP 10: Service Role Bypass
-- ==========================================

-- Create policies for service role (backend functions)
DO $$
DECLARE
    tbl TEXT;
    tables TEXT[] := ARRAY[
        'master_patients',
        'master_patient_notes',
        'master_patient_services',
        'master_patient_uploads',
        'master_patient_communications',
        'master_patient_tags',
        'master_patient_payments',
        'biosync_reports',
        'audit_log'
    ];
BEGIN
    FOREACH tbl IN ARRAY tables
    LOOP
        -- Skip if table doesn't exist
        IF NOT EXISTS (
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' 
            AND table_name = tbl
        ) THEN
            CONTINUE;
        END IF;
        
        -- Create service role policies
        EXECUTE format('DROP POLICY IF EXISTS service_role_all ON public.%I', tbl);
        EXECUTE format('CREATE POLICY service_role_all ON public.%I FOR ALL TO service_role USING (true) WITH CHECK (true)', tbl);
    END LOOP;
END $$;

-- ==========================================
-- STEP 11: Log this update
-- ==========================================

INSERT INTO public.audit_log (
    actor,
    action,
    table_name,
    row_pk,
    after_data,
    at
) VALUES (
    'Security Migration',
    'UPDATE_RLS_POLICIES',
    'system',
    'all_tables',
    jsonb_build_object(
        'script', '03_REAL_RLS_POLICIES.sql',
        'timestamp', now(),
        'description', 'Implemented proper role-based RLS policies'
    ),
    now()
);

COMMIT;

-- ==========================================
-- VERIFICATION QUERIES
-- ==========================================

/*
-- 1. Check all policies
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual::text as using_expression,
    with_check::text as with_check_expression
FROM pg_policies
WHERE schemaname IN ('public', 'storage')
ORDER BY schemaname, tablename, policyname;

-- 2. Test access for different roles (run as different users)
-- As admin:
SELECT count(*) FROM master_patients; -- Should see all

-- As front desk (Birmingham):
SELECT count(*) FROM master_patients WHERE first_visit_location = 'Birmingham'; -- Should match

-- 3. Verify no anon access
SELECT tablename, policyname, roles
FROM pg_policies
WHERE 'anon' = ANY(roles);

-- 4. Check active staff and their roles
SELECT email, full_name, role, location, is_active
FROM staff
WHERE is_active = true
ORDER BY role, full_name;
*/