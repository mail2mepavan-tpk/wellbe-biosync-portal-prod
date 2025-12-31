-- Total Transformation RLS Policies
-- Allow staff to read TT data
-- Created: August 11, 2025

-- ============================================
-- TT INTAKES TABLE POLICIES
-- ============================================

-- Drop existing policies if any
DROP POLICY IF EXISTS "Staff can view all TT intakes" ON tt_intakes;
DROP POLICY IF EXISTS "System can insert TT intakes" ON tt_intakes;
DROP POLICY IF EXISTS "System can update TT intakes" ON tt_intakes;
DROP POLICY IF EXISTS "Admin can delete TT intakes" ON tt_intakes;

-- Enable RLS on tt_intakes
ALTER TABLE tt_intakes ENABLE ROW LEVEL SECURITY;

-- Allow staff (authenticated users) to view all intakes
CREATE POLICY "Staff can view all TT intakes" ON tt_intakes
    FOR SELECT
    TO authenticated
    USING (true);

-- Allow system (service role) to insert intakes
CREATE POLICY "System can insert TT intakes" ON tt_intakes
    FOR INSERT
    TO service_role
    WITH CHECK (true);

-- Allow system to update intakes
CREATE POLICY "System can update TT intakes" ON tt_intakes
    FOR UPDATE
    TO service_role
    USING (true)
    WITH CHECK (true);

-- Allow admin users to delete intakes
CREATE POLICY "Admin can delete TT intakes" ON tt_intakes
    FOR DELETE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM auth.users
            WHERE auth.users.id = auth.uid()
            AND (auth.users.raw_user_meta_data->>'role' = 'admin' 
                OR auth.users.raw_user_meta_data->>'role' = 'administrator')
        )
    );

-- ============================================
-- TT WEEKLY PLANS TABLE POLICIES
-- ============================================

-- Drop existing policies if any
DROP POLICY IF EXISTS "Staff can view all TT plans" ON tt_weekly_plans;
DROP POLICY IF EXISTS "System can insert TT plans" ON tt_weekly_plans;
DROP POLICY IF EXISTS "System can update TT plans" ON tt_weekly_plans;
DROP POLICY IF EXISTS "Admin can delete TT plans" ON tt_weekly_plans;

-- Enable RLS on tt_weekly_plans
ALTER TABLE tt_weekly_plans ENABLE ROW LEVEL SECURITY;

-- Allow staff (authenticated users) to view all plans
CREATE POLICY "Staff can view all TT plans" ON tt_weekly_plans
    FOR SELECT
    TO authenticated
    USING (true);

-- Allow system (service role) to insert plans
CREATE POLICY "System can insert TT plans" ON tt_weekly_plans
    FOR INSERT
    TO service_role
    WITH CHECK (true);

-- Allow system to update plans
CREATE POLICY "System can update TT plans" ON tt_weekly_plans
    FOR UPDATE
    TO service_role
    USING (true)
    WITH CHECK (true);

-- Allow admin users to delete plans
CREATE POLICY "Admin can delete TT plans" ON tt_weekly_plans
    FOR DELETE
    TO authenticated
    USING (
        EXISTS (
            SELECT 1 FROM auth.users
            WHERE auth.users.id = auth.uid()
            AND (auth.users.raw_user_meta_data->>'role' = 'admin' 
                OR auth.users.raw_user_meta_data->>'role' = 'administrator')
        )
    );

-- ============================================
-- TT WEEKLY FOLLOWUPS TABLE POLICIES
-- ============================================

-- Drop existing policies if any
DROP POLICY IF EXISTS "Staff can view all TT followups" ON tt_weekly_followups;
DROP POLICY IF EXISTS "System can insert TT followups" ON tt_weekly_followups;
DROP POLICY IF EXISTS "System can update TT followups" ON tt_weekly_followups;

-- Enable RLS on tt_weekly_followups
ALTER TABLE tt_weekly_followups ENABLE ROW LEVEL SECURITY;

-- Allow staff (authenticated users) to view all followups
CREATE POLICY "Staff can view all TT followups" ON tt_weekly_followups
    FOR SELECT
    TO authenticated
    USING (true);

-- Allow system (service role) to insert followups
CREATE POLICY "System can insert TT followups" ON tt_weekly_followups
    FOR INSERT
    TO service_role
    WITH CHECK (true);

-- Allow system to update followups
CREATE POLICY "System can update TT followups" ON tt_weekly_followups
    FOR UPDATE
    TO service_role
    USING (true)
    WITH CHECK (true);

-- ============================================
-- TT FOLLOWUP TOKENS TABLE POLICIES
-- ============================================

-- Drop existing policies if any
DROP POLICY IF EXISTS "System can manage TT tokens" ON tt_followup_tokens;

-- Enable RLS on tt_followup_tokens
ALTER TABLE tt_followup_tokens ENABLE ROW LEVEL SECURITY;

-- Allow system (service role) full access to tokens
CREATE POLICY "System can manage TT tokens" ON tt_followup_tokens
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- ============================================
-- TT AUDIT LOG TABLE POLICIES
-- ============================================

-- Drop existing policies if any
DROP POLICY IF EXISTS "Staff can view TT audit logs" ON tt_audit_log;
DROP POLICY IF EXISTS "System can insert TT audit logs" ON tt_audit_log;

-- Enable RLS on tt_audit_log
ALTER TABLE tt_audit_log ENABLE ROW LEVEL SECURITY;

-- Allow staff (authenticated users) to view audit logs
CREATE POLICY "Staff can view TT audit logs" ON tt_audit_log
    FOR SELECT
    TO authenticated
    USING (true);

-- Allow system (service role) to insert audit logs
CREATE POLICY "System can insert TT audit logs" ON tt_audit_log
    FOR INSERT
    TO service_role
    WITH CHECK (true);

-- ============================================
-- TEMPORARY: Allow anon access for development
-- Remove these in production
-- ============================================

-- Allow anon to read for development
CREATE POLICY "TEMP: Anon can view TT intakes" ON tt_intakes
    FOR SELECT
    TO anon
    USING (true);

CREATE POLICY "TEMP: Anon can view TT plans" ON tt_weekly_plans
    FOR SELECT
    TO anon
    USING (true);

CREATE POLICY "TEMP: Anon can view TT followups" ON tt_weekly_followups
    FOR SELECT
    TO anon
    USING (true);

-- Note: In production, remove the TEMP policies and ensure
-- the TT reports page uses authenticated access