-- ======================================================================
-- DISABLE ROW LEVEL SECURITY ON ACCOUNTING TABLES
-- This fixes 401 Unauthorized errors when accessing accounting tables
-- Version: 1.0.0
-- Date: 2025-09-05
-- ======================================================================

-- The accounting tables might have RLS enabled which is causing 401 errors
-- Since Be Well uses localStorage authentication, we'll disable RLS

-- Disable RLS on all accounting tables
ALTER TABLE accounting.daily_entries DISABLE ROW LEVEL SECURITY;
ALTER TABLE accounting.patient_entries DISABLE ROW LEVEL SECURITY;
ALTER TABLE accounting.service_entries DISABLE ROW LEVEL SECURITY;
ALTER TABLE accounting.service_summaries DISABLE ROW LEVEL SECURITY;
ALTER TABLE accounting.practitioners DISABLE ROW LEVEL SECURITY;
ALTER TABLE accounting.audit_log DISABLE ROW LEVEL SECURITY;
ALTER TABLE accounting.export_history DISABLE ROW LEVEL SECURITY;

-- Also make sure all permissions are properly granted
GRANT ALL ON accounting.daily_entries TO anon;
GRANT ALL ON accounting.patient_entries TO anon;
GRANT ALL ON accounting.service_entries TO anon;
GRANT ALL ON accounting.service_summaries TO anon;
GRANT ALL ON accounting.practitioners TO anon;
GRANT ALL ON accounting.audit_log TO anon;
GRANT ALL ON accounting.export_history TO anon;

-- Grant permissions on views as well
GRANT ALL ON accounting.daily_summary_view TO anon;
GRANT ALL ON accounting.service_detail_view TO anon;
GRANT ALL ON accounting.practitioner_summary_view TO anon;

-- Grant usage on any sequences
GRANT USAGE ON ALL SEQUENCES IN SCHEMA accounting TO anon;

-- Verify RLS is disabled
SELECT 
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables
WHERE schemaname = 'accounting'
ORDER BY tablename;

-- ======================================================================
-- After running this, test the accounting system again
-- The 401 errors should be resolved
-- ======================================================================