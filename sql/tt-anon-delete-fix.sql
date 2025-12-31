-- Allow anon to delete TT records for development
-- Run this in Supabase SQL Editor

-- Drop existing delete policies
DROP POLICY IF EXISTS "Admin can delete TT intakes" ON tt_intakes;
DROP POLICY IF EXISTS "Admin can delete TT plans" ON tt_weekly_plans;

-- Allow anon to delete intakes (temporary for development)
CREATE POLICY "TEMP: Anon can delete TT intakes" ON tt_intakes
    FOR DELETE
    TO anon
    USING (true);

-- Allow anon to delete plans (temporary for development)
CREATE POLICY "TEMP: Anon can delete TT plans" ON tt_weekly_plans
    FOR DELETE
    TO anon
    USING (true);

-- Note: In production, remove these and use proper admin authentication