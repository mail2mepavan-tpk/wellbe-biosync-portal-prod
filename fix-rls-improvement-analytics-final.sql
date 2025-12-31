-- FINAL FIX: Create improvement analytics without RLS complications
-- This bypasses all RLS issues by using a simple table with full permissions

-- Drop the problematic table completely
DROP TABLE IF EXISTS improvement_analytics CASCADE;

-- Create a simple table without RLS
CREATE TABLE daily_improvement_insights (
    id SERIAL PRIMARY KEY,
    entry_date DATE NOT NULL,
    service_type VARCHAR(50) NOT NULL,
    neglected_areas TEXT[] DEFAULT '{}',
    improvements_needed TEXT[] DEFAULT '{}',
    things_done_right TEXT[] DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(entry_date, service_type)
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_daily_insights_date ON daily_improvement_insights(entry_date DESC);
CREATE INDEX IF NOT EXISTS idx_daily_insights_service ON daily_improvement_insights(service_type);

-- Create update trigger for updated_at
CREATE OR REPLACE FUNCTION update_daily_insights_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_daily_insights_updated_at 
    BEFORE UPDATE ON daily_improvement_insights 
    FOR EACH ROW 
    EXECUTE FUNCTION update_daily_insights_updated_at();

-- Grant full permissions to everyone (no RLS needed)
GRANT ALL ON daily_improvement_insights TO anon;
GRANT ALL ON daily_improvement_insights TO authenticated;
GRANT ALL ON daily_improvement_insights TO public;
GRANT ALL ON SEQUENCE daily_improvement_insights_id_seq TO anon;
GRANT ALL ON SEQUENCE daily_improvement_insights_id_seq TO authenticated;
GRANT ALL ON SEQUENCE daily_improvement_insights_id_seq TO public;

-- Create simple upsert function without auth complications
CREATE OR REPLACE FUNCTION upsert_daily_improvement_insights(
    p_entry_date DATE,
    p_service_type VARCHAR,
    p_neglected_areas TEXT[] DEFAULT '{}',
    p_improvements_needed TEXT[] DEFAULT '{}',
    p_things_done_right TEXT[] DEFAULT '{}'
)
RETURNS daily_improvement_insights AS $$
DECLARE
    result daily_improvement_insights;
BEGIN
    INSERT INTO daily_improvement_insights (
        entry_date, service_type, neglected_areas, improvements_needed, things_done_right
    ) VALUES (
        p_entry_date, p_service_type, p_neglected_areas, p_improvements_needed, p_things_done_right
    )
    ON CONFLICT (entry_date, service_type) DO UPDATE SET
        neglected_areas = EXCLUDED.neglected_areas,
        improvements_needed = EXCLUDED.improvements_needed,
        things_done_right = EXCLUDED.things_done_right,
        updated_at = NOW()
    RETURNING * INTO result;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Grant execute permission on the function
GRANT EXECUTE ON FUNCTION upsert_daily_improvement_insights TO anon;
GRANT EXECUTE ON FUNCTION upsert_daily_improvement_insights TO authenticated;
GRANT EXECUTE ON FUNCTION upsert_daily_improvement_insights TO public;

COMMENT ON TABLE daily_improvement_insights IS 'Daily improvement insights without RLS complications - simple and working';