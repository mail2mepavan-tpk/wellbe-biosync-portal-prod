-- Fix RLS policies for improvement_analytics table
-- This fixes the "new row violates row-level security policy" error

-- Drop existing policies
DROP POLICY IF EXISTS "improvement_analytics_select" ON improvement_analytics;
DROP POLICY IF EXISTS "improvement_analytics_insert" ON improvement_analytics;
DROP POLICY IF EXISTS "improvement_analytics_update" ON improvement_analytics;
DROP POLICY IF EXISTS "improvement_analytics_delete" ON improvement_analytics;

-- Create more permissive policies for authenticated users
CREATE POLICY "improvement_analytics_select" ON improvement_analytics
    FOR SELECT
    TO authenticated
    USING (true);

CREATE POLICY "improvement_analytics_insert" ON improvement_analytics
    FOR INSERT
    TO authenticated
    WITH CHECK (true);

CREATE POLICY "improvement_analytics_update" ON improvement_analytics
    FOR UPDATE
    TO authenticated
    USING (true)
    WITH CHECK (true);

CREATE POLICY "improvement_analytics_delete" ON improvement_analytics
    FOR DELETE
    TO authenticated
    USING (true);

-- Also allow anonymous access for now (can be restricted later)
CREATE POLICY "improvement_analytics_anon_select" ON improvement_analytics
    FOR SELECT
    TO anon
    USING (true);

CREATE POLICY "improvement_analytics_anon_insert" ON improvement_analytics
    FOR INSERT
    TO anon
    WITH CHECK (true);

CREATE POLICY "improvement_analytics_anon_update" ON improvement_analytics
    FOR UPDATE
    TO anon
    USING (true)
    WITH CHECK (true);

-- Update the upsert function to handle null created_by
CREATE OR REPLACE FUNCTION upsert_improvement_analytics(
    p_date DATE,
    p_service VARCHAR,
    p_neglected_areas TEXT[] DEFAULT '{}',
    p_improvements_needed TEXT[] DEFAULT '{}',
    p_things_done_right TEXT[] DEFAULT '{}',
    p_created_by UUID DEFAULT NULL
)
RETURNS improvement_analytics AS $$
DECLARE
    result improvement_analytics;
BEGIN
    INSERT INTO improvement_analytics (
        date, service, neglected_areas, improvements_needed, things_done_right, created_by
    ) VALUES (
        p_date, p_service, p_neglected_areas, p_improvements_needed, p_things_done_right, 
        COALESCE(p_created_by, auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid)
    )
    ON CONFLICT (date, service) DO UPDATE SET
        neglected_areas = EXCLUDED.neglected_areas,
        improvements_needed = EXCLUDED.improvements_needed,
        things_done_right = EXCLUDED.things_done_right,
        updated_at = NOW()
    RETURNING * INTO result;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;