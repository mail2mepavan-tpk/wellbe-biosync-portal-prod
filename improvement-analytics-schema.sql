-- ======================================================================
-- IMPROVEMENT ANALYTICS TABLE
-- For storing daily improvement insights: neglected areas, improvements, and successes
-- ======================================================================

-- Create the improvement analytics table
CREATE TABLE IF NOT EXISTS improvement_analytics (
    id SERIAL PRIMARY KEY,
    
    -- Date and Service identification
    date DATE NOT NULL,
    service VARCHAR(50) NOT NULL,
    
    -- Three categories of insights
    neglected_areas TEXT[] DEFAULT '{}',
    improvements_needed TEXT[] DEFAULT '{}',
    things_done_right TEXT[] DEFAULT '{}',
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id),
    
    -- Ensure one entry per date/service combination
    UNIQUE(date, service)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_improvement_date ON improvement_analytics(date DESC);
CREATE INDEX IF NOT EXISTS idx_improvement_service ON improvement_analytics(service);
CREATE INDEX IF NOT EXISTS idx_improvement_date_service ON improvement_analytics(date DESC, service);

-- Create update trigger for updated_at
CREATE OR REPLACE FUNCTION update_improvement_analytics_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_improvement_analytics_updated_at 
    BEFORE UPDATE ON improvement_analytics 
    FOR EACH ROW 
    EXECUTE FUNCTION update_improvement_analytics_updated_at();

-- Enable Row Level Security
ALTER TABLE improvement_analytics ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Allow authenticated users to view all data
CREATE POLICY "improvement_analytics_select" ON improvement_analytics
    FOR SELECT
    TO authenticated
    USING (true);

-- Allow authenticated users to insert their own data
CREATE POLICY "improvement_analytics_insert" ON improvement_analytics
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = created_by OR created_by IS NULL);

-- Allow authenticated users to update their own data
CREATE POLICY "improvement_analytics_update" ON improvement_analytics
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = created_by OR created_by IS NULL)
    WITH CHECK (auth.uid() = created_by OR created_by IS NULL);

-- Allow authenticated users to delete their own data
CREATE POLICY "improvement_analytics_delete" ON improvement_analytics
    FOR DELETE
    TO authenticated
    USING (auth.uid() = created_by OR created_by IS NULL);

-- Function to upsert improvement analytics data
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
        COALESCE(p_created_by, auth.uid())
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

-- Grant permissions
GRANT ALL ON improvement_analytics TO authenticated;
GRANT ALL ON SEQUENCE improvement_analytics_id_seq TO authenticated;

COMMENT ON TABLE improvement_analytics IS 'Daily improvement insights and analysis for each service';
COMMENT ON COLUMN improvement_analytics.neglected_areas IS 'Array of areas that were neglected or overlooked';
COMMENT ON COLUMN improvement_analytics.improvements_needed IS 'Array of areas that need improvement';
COMMENT ON COLUMN improvement_analytics.things_done_right IS 'Array of things that were done well';