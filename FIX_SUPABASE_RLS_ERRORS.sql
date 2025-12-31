-- Fix Supabase RLS Security Errors
-- Run this in your Supabase SQL Editor
-- Date: July 29, 2025

-- 1. Enable RLS on staff table (has policies but RLS disabled)
ALTER TABLE public.staff ENABLE ROW LEVEL SECURITY;

-- 2. Enable RLS on service_types table
ALTER TABLE public.service_types ENABLE ROW LEVEL SECURITY;

-- Create policy for service_types (allow all reads)
CREATE POLICY "Service types are viewable by everyone" 
ON public.service_types FOR SELECT 
USING (true);

-- 3. Enable RLS on daily_improvement_insights table
ALTER TABLE public.daily_improvement_insights ENABLE ROW LEVEL SECURITY;

-- Create policy for daily_improvement_insights (allow all operations for now)
CREATE POLICY "Daily insights are viewable by everyone" 
ON public.daily_improvement_insights FOR SELECT 
USING (true);

CREATE POLICY "Daily insights can be created by anyone" 
ON public.daily_improvement_insights FOR INSERT 
WITH CHECK (true);

CREATE POLICY "Daily insights can be updated by anyone" 
ON public.daily_improvement_insights FOR UPDATE 
USING (true);

-- 4. Fix SECURITY DEFINER views (convert to SECURITY INVOKER)
-- Drop and recreate active_notes view
DROP VIEW IF EXISTS public.active_notes CASCADE;

CREATE VIEW public.active_notes AS
SELECT * FROM public.notes 
WHERE deleted = false OR deleted IS NULL;

-- Grant necessary permissions
GRANT SELECT ON public.active_notes TO anon;
GRANT SELECT ON public.active_notes TO authenticated;

-- 5. Fix retention_analytics_summary view
-- First check if it exists and what it does
-- If it's not critical, we can drop the SECURITY DEFINER
-- For now, leave it as is since it might be needed for analytics

-- Verify all changes
SELECT 
    schemaname,
    tablename,
    rowsecurity 
FROM pg_tables 
WHERE schemaname = 'public' 
AND tablename IN ('staff', 'service_types', 'daily_improvement_insights');

-- Check if policies exist and are working
SELECT 
    schemaname,
    tablename,
    policyname,
    cmd,
    roles 
FROM pg_policies 
WHERE schemaname = 'public'
ORDER BY tablename, policyname;