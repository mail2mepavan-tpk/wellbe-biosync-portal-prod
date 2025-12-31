-- ==========================================
-- RLS COVERAGE VERIFICATION
-- Version: 1.0
-- Date: 2025-01-17
-- ==========================================
-- Comprehensive check for Row Level Security across all sensitive tables

-- Create function to verify RLS coverage
CREATE OR REPLACE FUNCTION verify_rls_coverage()
RETURNS TABLE(
    table_name text,
    has_rls boolean,
    policy_count integer,
    has_select_policy boolean,
    has_insert_policy boolean,
    has_update_policy boolean,
    has_delete_policy boolean,
    issue text
) AS $$
BEGIN
    RETURN QUERY
    WITH tables_to_check AS (
        SELECT 
            t.tablename::text as tname,
            c.relrowsecurity as rls_enabled
        FROM pg_tables t
        JOIN pg_class c ON c.relname = t.tablename
        WHERE t.schemaname = 'public'
        AND (
            t.tablename LIKE 'master_%' OR 
            t.tablename LIKE 'biosync_%' OR
            t.tablename = 'audit_log'
        )
    ),
    policy_details AS (
        SELECT 
            p.tablename,
            p.policyname,
            p.cmd,
            COUNT(*) OVER (PARTITION BY p.tablename) as policy_count,
            bool_or(p.cmd = 'SELECT') OVER (PARTITION BY p.tablename) as has_select,
            bool_or(p.cmd = 'INSERT') OVER (PARTITION BY p.tablename) as has_insert,
            bool_or(p.cmd = 'UPDATE') OVER (PARTITION BY p.tablename) as has_update,
            bool_or(p.cmd = 'DELETE') OVER (PARTITION BY p.tablename) as has_delete
        FROM pg_policies p
        WHERE p.schemaname = 'public'
    )
    SELECT DISTINCT
        tc.tname,
        tc.rls_enabled,
        COALESCE(pd.policy_count, 0),
        COALESCE(pd.has_select, false),
        COALESCE(pd.has_insert, false),
        COALESCE(pd.has_update, false),
        COALESCE(pd.has_delete, false),
        CASE 
            WHEN NOT tc.rls_enabled THEN 'RLS DISABLED - HIGH RISK!'
            WHEN COALESCE(pd.policy_count, 0) = 0 THEN 'NO POLICIES - Table is inaccessible!'
            WHEN NOT COALESCE(pd.has_select, false) THEN 'Missing SELECT policy'
            ELSE 'OK'
        END as issue
    FROM tables_to_check tc
    LEFT JOIN policy_details pd ON pd.tablename = tc.tname
    ORDER BY 
        CASE 
            WHEN NOT tc.rls_enabled THEN 1
            WHEN COALESCE(pd.policy_count, 0) = 0 THEN 2
            ELSE 3
        END,
        tc.tname;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Check for any policies using USING (true) - potential security risk
CREATE OR REPLACE FUNCTION find_permissive_policies()
RETURNS TABLE(
    tablename text,
    policyname text,
    cmd text,
    qual text,
    issue text
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        p.tablename::text,
        p.policyname::text,
        p.cmd::text,
        p.qual::text,
        CASE 
            WHEN p.qual = '(true)' OR p.qual = 'true' THEN 'ALLOWS ALL - CRITICAL SECURITY RISK!'
            WHEN p.qual LIKE '%true%' THEN 'May be too permissive - review needed'
            ELSE 'Check manually'
        END as issue
    FROM pg_policies p
    WHERE p.schemaname = 'public'
    AND (
        p.qual = '(true)' OR 
        p.qual = 'true' OR
        p.qual ILIKE '%true%'
    )
    ORDER BY 
        CASE 
            WHEN p.qual = '(true)' OR p.qual = 'true' THEN 1
            ELSE 2
        END,
        p.tablename;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==========================================
-- RUN VERIFICATION
-- ==========================================

-- 1. Check RLS coverage
SELECT * FROM verify_rls_coverage()
WHERE issue != 'OK';

-- 2. Find overly permissive policies
SELECT * FROM find_permissive_policies();

-- 3. Check for tables that might need RLS but don't have it
SELECT 
    table_name,
    'No RLS - contains sensitive data?' as potential_issue
FROM information_schema.tables t
WHERE table_schema = 'public'
AND table_type = 'BASE TABLE'
AND (
    table_name LIKE '%patient%' OR
    table_name LIKE '%payment%' OR
    table_name LIKE '%health%' OR
    table_name LIKE '%medical%' OR
    table_name LIKE '%personal%'
)
AND NOT EXISTS (
    SELECT 1 FROM pg_class c 
    WHERE c.relname = t.table_name 
    AND c.relrowsecurity = true
)
ORDER BY table_name;

-- 4. Summary dashboard
WITH coverage AS (
    SELECT * FROM verify_rls_coverage()
)
SELECT 
    COUNT(*) as total_tables,
    SUM(CASE WHEN has_rls THEN 1 ELSE 0 END) as tables_with_rls,
    SUM(CASE WHEN issue = 'OK' THEN 1 ELSE 0 END) as fully_secured,
    SUM(CASE WHEN issue != 'OK' THEN 1 ELSE 0 END) as needs_attention,
    ROUND(100.0 * SUM(CASE WHEN has_rls THEN 1 ELSE 0 END) / COUNT(*), 1) as rls_coverage_percent
FROM coverage;

-- 5. Grant execution permissions
GRANT EXECUTE ON FUNCTION verify_rls_coverage() TO authenticated;
GRANT EXECUTE ON FUNCTION find_permissive_policies() TO authenticated;