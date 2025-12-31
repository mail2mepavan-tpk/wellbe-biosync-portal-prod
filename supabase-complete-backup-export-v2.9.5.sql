-- ======================================================================
-- COMPLETE SUPABASE DATABASE BACKUP EXPORT v2.9.5
-- CAFÉ CHART FIXES VERSION - Run this in Supabase SQL Editor to export all data
-- ======================================================================

-- Export retention_analytics data (includes café revenue data)
COPY (SELECT * FROM retention_analytics ORDER BY date DESC) TO STDOUT WITH CSV HEADER;

-- Export daily_improvement_insights data (new table without RLS issues)
COPY (SELECT * FROM daily_improvement_insights ORDER BY entry_date DESC) TO STDOUT WITH CSV HEADER;

-- Export staff_accounts data
COPY (SELECT * FROM staff_accounts ORDER BY created_at DESC) TO STDOUT WITH CSV HEADER;

-- Export auth.users data (if accessible)
-- COPY (SELECT id, email, created_at FROM auth.users) TO STDOUT WITH CSV HEADER;

-- ======================================================================
-- TABLE SCHEMA BACKUP
-- ======================================================================

-- Show table structures
\d retention_analytics
\d daily_improvement_insights  
\d staff_accounts

-- List all functions
SELECT routine_name, routine_definition 
FROM information_schema.routines 
WHERE routine_schema = 'public' 
AND routine_type = 'FUNCTION';

-- List all triggers
SELECT trigger_name, event_manipulation, event_object_table 
FROM information_schema.triggers 
WHERE trigger_schema = 'public';

-- List all policies (RLS)
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual 
FROM pg_policies 
WHERE schemaname = 'public';

-- ======================================================================
-- RECOVERY SQL SCRIPTS VERIFICATION
-- ======================================================================

-- Verify these files exist and are up to date:
-- 1. supabase-retention-analytics.sql - Main analytics schema
-- 2. fix-rls-improvement-analytics-final.sql - Improvement analytics without RLS
-- 3. supabase-staff-auth-fix.sql - Staff authentication system

-- ======================================================================
-- CAFÉ CHART FUNCTIONALITY VERIFICATION
-- ======================================================================

-- Check café revenue data for chart functionality
SELECT date, cafe_revenue, service 
FROM retention_analytics 
WHERE service = 'cafe' 
ORDER BY date DESC 
LIMIT 10;

-- Verify date range queries work properly (for weekly/monthly charts)
SELECT COUNT(*) as total_cafe_entries,
       MIN(date) as earliest_date,
       MAX(date) as latest_date
FROM retention_analytics 
WHERE service = 'cafe' 
AND cafe_revenue IS NOT NULL;

-- ======================================================================
-- BACKUP TIMESTAMP AND VERSION INFO
-- ======================================================================

SELECT NOW() as backup_timestamp, 'v2.9.5-cafe-chart-fixes' as version;