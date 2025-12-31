-- Fix Function Search Path Warnings
-- Run this AFTER the RLS fixes
-- Date: July 29, 2025

-- This fixes the search_path security warnings by setting explicit search paths
-- for all functions to prevent SQL injection vulnerabilities

-- 1. Fix hash_password function
ALTER FUNCTION public.hash_password(text)
SET search_path = pg_catalog, public;

-- 2. Fix update_improvement_analytics_updated_at function
ALTER FUNCTION public.update_improvement_analytics_updated_at()
SET search_path = pg_catalog, public;

-- 3. Fix create_staff_user function
ALTER FUNCTION public.create_staff_user(text, text, text, text, text)
SET search_path = pg_catalog, public;

-- 4. Fix authenticate_staff function
ALTER FUNCTION public.authenticate_staff(text, text)
SET search_path = pg_catalog, public;

-- 5. Fix test_staff_connection function
ALTER FUNCTION public.test_staff_connection()
SET search_path = pg_catalog, public;

-- 6. Fix get_retention_analytics function
ALTER FUNCTION public.get_retention_analytics(date, date)
SET search_path = pg_catalog, public;

-- 7. Fix upsert_retention_analytics function
-- Need to check the parameters first
-- This might have different parameters, adjust as needed
ALTER FUNCTION public.upsert_retention_analytics(date, integer, integer, integer, numeric, numeric, numeric, numeric, numeric, integer, integer, integer, text, text)
SET search_path = pg_catalog, public;

-- 8. Fix update_daily_insights_updated_at function
ALTER FUNCTION public.update_daily_insights_updated_at()
SET search_path = pg_catalog, public;

-- 9. Fix upsert_daily_improvement_insights function
-- Check parameters and adjust if needed
ALTER FUNCTION public.upsert_daily_improvement_insights(date, text, text, jsonb, text, text)
SET search_path = pg_catalog, public;

-- 10. Fix update_updated_at_column function
ALTER FUNCTION public.update_updated_at_column()
SET search_path = pg_catalog, public;

-- 11. Fix log_activity function
-- Check parameters and adjust if needed
ALTER FUNCTION public.log_activity(text, text, jsonb, text, text, text)
SET search_path = pg_catalog, public;

-- Verify all functions now have search_path set
SELECT 
    n.nspname as schema,
    p.proname as function_name,
    p.prosecdef as security_definer,
    p.proconfig as config
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public'
AND p.prokind = 'f'
ORDER BY p.proname;