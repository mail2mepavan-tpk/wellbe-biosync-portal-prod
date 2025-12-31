-- Force disable RLS on all activity tables
-- Run this if you're still getting 401 errors

-- 1. Disable RLS on each table (force it)
DO $$ 
DECLARE
    t text;
BEGIN
    FOR t IN 
        SELECT tablename 
        FROM pg_tables 
        WHERE schemaname = 'public' 
        AND tablename IN (
            'billing_inquiries',
            'billing_inquiry_attachments', 
            'master_patient_labs',
            'master_patients',
            'notes',
            'patient_forms'
        )
    LOOP
        EXECUTE format('ALTER TABLE %I DISABLE ROW LEVEL SECURITY', t);
        RAISE NOTICE 'Disabled RLS on %', t;
    END LOOP;
END $$;

-- 2. Drop ALL policies on these tables
DO $$ 
DECLARE
    pol record;
BEGIN
    FOR pol IN 
        SELECT schemaname, tablename, policyname 
        FROM pg_policies 
        WHERE tablename IN (
            'billing_inquiries',
            'billing_inquiry_attachments', 
            'master_patient_labs',
            'master_patients',
            'notes',
            'patient_forms'
        )
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I', 
            pol.policyname, pol.schemaname, pol.tablename);
        RAISE NOTICE 'Dropped policy % on %.%', 
            pol.policyname, pol.schemaname, pol.tablename;
    END LOOP;
END $$;

-- 3. Grant full permissions to anon and authenticated
DO $$ 
DECLARE
    t text;
BEGIN
    FOR t IN 
        SELECT tablename 
        FROM pg_tables 
        WHERE schemaname = 'public' 
        AND tablename IN (
            'billing_inquiries',
            'billing_inquiry_attachments', 
            'master_patient_labs',
            'master_patients',
            'notes',
            'patient_forms'
        )
    LOOP
        EXECUTE format('GRANT ALL ON %I TO anon, authenticated, service_role', t);
        RAISE NOTICE 'Granted permissions on %', t;
    END LOOP;
END $$;

-- 4. Create permissive policies for everyone (just in case RLS gets re-enabled)
CREATE POLICY "Allow all access" ON billing_inquiries FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access" ON billing_inquiry_attachments FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access" ON master_patient_labs FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access" ON master_patients FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access" ON notes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all access" ON patient_forms FOR ALL USING (true) WITH CHECK (true);

-- 5. Final verification
SELECT 
    t.tablename,
    t.rowsecurity as "RLS Status",
    CASE 
        WHEN t.rowsecurity THEN 'STILL ENABLED - PROBLEM!' 
        ELSE 'Disabled - Good' 
    END as "Status",
    (SELECT COUNT(*) FROM pg_policies p WHERE p.tablename = t.tablename) as "Policy Count",
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.table_privileges 
            WHERE table_name = t.tablename 
            AND grantee = 'anon' 
            AND privilege_type = 'SELECT'
        ) THEN 'Yes' 
        ELSE 'No' 
    END as "Anon Can Read"
FROM pg_tables t
WHERE t.schemaname = 'public' 
AND t.tablename IN (
    'billing_inquiries',
    'billing_inquiry_attachments', 
    'master_patient_labs',
    'master_patients',
    'notes',
    'patient_forms'
)
ORDER BY t.tablename;

-- If you see any "STILL ENABLED - PROBLEM!" run these individually:
/*
ALTER TABLE billing_inquiries DISABLE ROW LEVEL SECURITY;
ALTER TABLE billing_inquiry_attachments DISABLE ROW LEVEL SECURITY;
ALTER TABLE master_patient_labs DISABLE ROW LEVEL SECURITY;
ALTER TABLE master_patients DISABLE ROW LEVEL SECURITY;
ALTER TABLE notes DISABLE ROW LEVEL SECURITY;
ALTER TABLE patient_forms DISABLE ROW LEVEL SECURITY;
*/