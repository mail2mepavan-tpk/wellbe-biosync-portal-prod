-- ======================================================================
-- EXPOSE ACCOUNTING TABLES TO SUPABASE API
-- This migration exposes the accounting schema tables to the REST API
-- Version: 1.0.0
-- Date: 2025-09-04
-- ======================================================================

-- By default, Supabase only exposes the 'public' schema through its REST API
-- We need to explicitly grant permissions for the accounting schema

-- First, ensure the accounting schema exists
CREATE SCHEMA IF NOT EXISTS accounting;

-- Grant usage on the accounting schema to anon and authenticated roles
GRANT USAGE ON SCHEMA accounting TO anon;
GRANT USAGE ON SCHEMA accounting TO authenticated;

-- Grant SELECT permissions on all tables in accounting schema to authenticated users
GRANT SELECT ON ALL TABLES IN SCHEMA accounting TO authenticated;
GRANT SELECT ON ALL SEQUENCES IN SCHEMA accounting TO authenticated;

-- Grant INSERT, UPDATE permissions for authenticated users
GRANT INSERT, UPDATE ON accounting.daily_entries TO authenticated;
GRANT INSERT, UPDATE ON accounting.patient_entries TO authenticated;
GRANT INSERT, UPDATE ON accounting.service_entries TO authenticated;
GRANT INSERT, UPDATE ON accounting.service_summaries TO authenticated;
GRANT INSERT, UPDATE ON accounting.practitioners TO authenticated;
GRANT INSERT ON accounting.audit_log TO authenticated;
GRANT INSERT ON accounting.export_history TO authenticated;

-- Grant access to views
GRANT SELECT ON accounting.daily_summary_view TO authenticated;
GRANT SELECT ON accounting.service_detail_view TO authenticated;
GRANT SELECT ON accounting.practitioner_summary_view TO authenticated;

-- Alternative approach: Add accounting schema to exposed schemas
-- This is done in Supabase Dashboard under Settings > API > Exposed schemas
-- But we'll ensure proper permissions are set here

-- Create a function to check if tables are accessible
CREATE OR REPLACE FUNCTION accounting.check_api_access()
RETURNS TABLE (
    table_name text,
    has_select boolean,
    has_insert boolean,
    has_update boolean
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        t.table_name::text,
        has_table_privilege('authenticated', 'accounting.' || t.table_name, 'SELECT') as has_select,
        has_table_privilege('authenticated', 'accounting.' || t.table_name, 'INSERT') as has_insert,
        has_table_privilege('authenticated', 'accounting.' || t.table_name, 'UPDATE') as has_update
    FROM information_schema.tables t
    WHERE t.table_schema = 'accounting'
    AND t.table_type = 'BASE TABLE'
    ORDER BY t.table_name;
END;
$$ LANGUAGE plpgsql;

-- Grant execute on the function
GRANT EXECUTE ON FUNCTION accounting.check_api_access() TO authenticated;

-- ======================================================================
-- IMPORTANT NOTE:
-- After running this migration, you may need to:
-- 1. Go to Supabase Dashboard
-- 2. Navigate to Settings > API
-- 3. Under "Exposed schemas", add 'accounting' to the list
-- 4. Save the settings
-- 
-- This ensures the REST API will expose the accounting schema tables
-- ======================================================================