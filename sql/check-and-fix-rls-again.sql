-- Check which tables still have RLS enabled and fix them

-- First, see the current RLS status
SELECT 
    tablename,
    rowsecurity as "RLS Enabled",
    (SELECT COUNT(*) FROM pg_policies WHERE tablename = t.tablename) as "Policy Count"
FROM pg_tables t
WHERE schemaname = 'public' 
AND tablename IN (
    'patient_forms', 
    'notes', 
    'master_patient_labs', 
    'billing_inquiry_attachments',
    'billing_inquiries',
    'master_patients'
)
ORDER BY tablename;

-- If any still show TRUE for RLS Enabled, run these commands one by one:
-- (Sometimes they need to be run individually)

-- 1. Billing inquiries
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'billing_inquiries' AND rowsecurity = true) THEN
        ALTER TABLE billing_inquiries DISABLE ROW LEVEL SECURITY;
        RAISE NOTICE 'Disabled RLS on billing_inquiries';
    END IF;
END $$;

-- 2. Billing inquiry attachments  
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'billing_inquiry_attachments' AND rowsecurity = true) THEN
        ALTER TABLE billing_inquiry_attachments DISABLE ROW LEVEL SECURITY;
        RAISE NOTICE 'Disabled RLS on billing_inquiry_attachments';
    END IF;
END $$;

-- 3. Master patient labs
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'master_patient_labs' AND rowsecurity = true) THEN
        ALTER TABLE master_patient_labs DISABLE ROW LEVEL SECURITY;
        RAISE NOTICE 'Disabled RLS on master_patient_labs';
    END IF;
END $$;

-- 4. Notes
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'notes' AND rowsecurity = true) THEN
        ALTER TABLE notes DISABLE ROW LEVEL SECURITY;
        RAISE NOTICE 'Disabled RLS on notes';
    END IF;
END $$;

-- 5. Patient forms
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'patient_forms' AND rowsecurity = true) THEN
        ALTER TABLE patient_forms DISABLE ROW LEVEL SECURITY;
        RAISE NOTICE 'Disabled RLS on patient_forms';
    END IF;
END $$;

-- 6. Master patients
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'master_patients' AND rowsecurity = true) THEN
        ALTER TABLE master_patients DISABLE ROW LEVEL SECURITY;
        RAISE NOTICE 'Disabled RLS on master_patients';
    END IF;
END $$;

-- Final check - all should show FALSE for RLS
SELECT 
    tablename,
    rowsecurity as "RLS Should Be FALSE",
    CASE WHEN rowsecurity THEN 'STILL NEEDS FIXING!' ELSE 'OK - RLS Disabled' END as status
FROM pg_tables
WHERE schemaname = 'public' 
AND tablename IN (
    'patient_forms', 
    'notes', 
    'master_patient_labs', 
    'billing_inquiry_attachments',
    'billing_inquiries',
    'master_patients'
)
ORDER BY tablename;