-- ==========================================
-- HEALTH CHECK SUPPORT FUNCTIONS
-- Version: 1.0
-- Date: 2025-01-17
-- ==========================================
-- Creates functions needed by the health check endpoint

-- Get server time for clock drift check
CREATE OR REPLACE FUNCTION get_server_time()
RETURNS timestamptz AS $$
BEGIN
    RETURN NOW();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION get_server_time() TO authenticated;

-- Optional: Create a dedicated health check role
-- CREATE ROLE health_monitor WITH LOGIN;
-- GRANT EXECUTE ON FUNCTION get_server_time() TO health_monitor;

-- ==========================================
-- VERIFY SETUP
-- ==========================================

-- Test the function
SELECT get_server_time() as server_time, NOW() as db_time;

-- Check permissions
SELECT 
    p.proname as function_name,
    r.rolname as role,
    has_function_privilege(r.oid, p.oid, 'EXECUTE') as can_execute
FROM pg_proc p
CROSS JOIN pg_roles r
WHERE p.proname = 'get_server_time'
AND r.rolname IN ('authenticated', 'anon', 'service_role')
ORDER BY r.rolname;