-- ======================================================================
-- CHECK ACCOUNTING SETUP AND FIX COMMON ISSUES
-- Diagnostic and fix script for accounting schema
-- Version: 1.0.0
-- Date: 2025-09-05
-- ======================================================================

-- 1. Check if accounting schema exists
SELECT 
    schema_name,
    schema_owner
FROM information_schema.schemata 
WHERE schema_name = 'accounting';

-- 2. Check tables in accounting schema
SELECT 
    table_schema,
    table_name,
    table_type
FROM information_schema.tables 
WHERE table_schema = 'accounting'
ORDER BY table_name;

-- 3. Check current search path
SHOW search_path;

-- 4. Add accounting to search path (this might help with API access)
ALTER DATABASE postgres SET search_path TO public, accounting, extensions;

-- 5. Grant all permissions more explicitly
GRANT USAGE ON SCHEMA accounting TO PUBLIC;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA accounting TO PUBLIC;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA accounting TO PUBLIC;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA accounting TO PUBLIC;

-- 6. Create simple test to verify access
DO $$
BEGIN
    -- Try to select from accounting.daily_entries
    IF EXISTS (SELECT 1 FROM accounting.daily_entries LIMIT 1) THEN
        RAISE NOTICE 'Successfully accessed accounting.daily_entries';
    ELSE
        RAISE NOTICE 'No data in accounting.daily_entries but table is accessible';
    END IF;
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Error accessing accounting.daily_entries: %', SQLERRM;
END $$;

-- 7. Alternative: Create views in public schema that point to accounting tables
-- This is a workaround if the accounting schema cannot be exposed
CREATE OR REPLACE VIEW public.accounting_daily_entries AS 
SELECT * FROM accounting.daily_entries;

CREATE OR REPLACE VIEW public.accounting_patient_entries AS 
SELECT * FROM accounting.patient_entries;

CREATE OR REPLACE VIEW public.accounting_service_entries AS 
SELECT * FROM accounting.service_entries;

-- Grant permissions on these views
GRANT ALL ON public.accounting_daily_entries TO PUBLIC;
GRANT ALL ON public.accounting_patient_entries TO PUBLIC;
GRANT ALL ON public.accounting_service_entries TO PUBLIC;

-- 8. Show final status
SELECT 
    'Schema exists' as check_type,
    EXISTS(SELECT 1 FROM information_schema.schemata WHERE schema_name = 'accounting') as status
UNION ALL
SELECT 
    'Tables exist' as check_type,
    EXISTS(SELECT 1 FROM information_schema.tables WHERE table_schema = 'accounting') as status
UNION ALL
SELECT 
    'Public has usage' as check_type,
    EXISTS(SELECT 1 FROM information_schema.role_usage_grants WHERE object_schema = 'accounting' AND grantee = 'PUBLIC') as status;

-- ======================================================================
-- If this doesn't work, we may need to use the public schema approach
-- (migration 003-move-accounting-to-public-schema.sql)
-- ======================================================================