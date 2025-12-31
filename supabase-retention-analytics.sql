-- ======================================================================
-- BE WELL RETENTION ANALYTICS DATABASE
-- Single source of truth for all patient retention data
-- ======================================================================

-- Drop existing table if needed (for clean setup)
DROP TABLE IF EXISTS retention_analytics CASCADE;

-- Create the main analytics table
CREATE TABLE retention_analytics (
    id SERIAL PRIMARY KEY,
    
    -- Date and Service identification
    date DATE NOT NULL,
    service VARCHAR(50) NOT NULL,
    
    -- New Client metrics
    new_scheduled INTEGER DEFAULT 0,
    new_showed INTEGER DEFAULT 0,
    new_noshows INTEGER DEFAULT 0,
    new_rescheduled INTEGER DEFAULT 0,
    
    -- Existing Client metrics
    existing_scheduled INTEGER DEFAULT 0,
    existing_showed INTEGER DEFAULT 0,
    existing_noshows INTEGER DEFAULT 0,
    existing_rescheduled INTEGER DEFAULT 0,
    
    -- Other metrics
    client_reevaluation INTEGER DEFAULT 0,
    cafe_revenue DECIMAL(10,2) DEFAULT 0.00,
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES auth.users(id),
    
    -- Ensure one entry per date/service combination
    UNIQUE(date, service)
);

-- Create indexes for performance
CREATE INDEX idx_retention_date ON retention_analytics(date DESC);
CREATE INDEX idx_retention_service ON retention_analytics(service);
CREATE INDEX idx_retention_date_service ON retention_analytics(date DESC, service);

-- Create update trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_retention_analytics_updated_at 
    BEFORE UPDATE ON retention_analytics 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Enable Row Level Security
ALTER TABLE retention_analytics ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- Allow authenticated users to view all data
CREATE POLICY "retention_analytics_select" ON retention_analytics
    FOR SELECT
    TO authenticated
    USING (true);

-- Allow authenticated users to insert their own data
CREATE POLICY "retention_analytics_insert" ON retention_analytics
    FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = created_by OR created_by IS NULL);

-- Allow authenticated users to update their own data
CREATE POLICY "retention_analytics_update" ON retention_analytics
    FOR UPDATE
    TO authenticated
    USING (auth.uid() = created_by OR created_by IS NULL)
    WITH CHECK (auth.uid() = created_by OR created_by IS NULL);

-- Allow authenticated users to delete their own data
CREATE POLICY "retention_analytics_delete" ON retention_analytics
    FOR DELETE
    TO authenticated
    USING (auth.uid() = created_by OR created_by IS NULL);

-- Service types for validation (optional - can be used in frontend)
CREATE TABLE IF NOT EXISTS service_types (
    id SERIAL PRIMARY KEY,
    code VARCHAR(20) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    active BOOLEAN DEFAULT true
);

-- Insert default service types
INSERT INTO service_types (code, name) VALUES
    ('chiro', 'Chiropractic'),
    ('massage', 'Massage Therapy'),
    ('colon', 'Colon Hydrotherapy'),
    ('iv', 'IV Therapy'),
    ('dry', 'Dry Needling'),
    ('lab', 'Lab Analysis')
ON CONFLICT (code) DO NOTHING;

-- Helper function to get analytics data for a date range
CREATE OR REPLACE FUNCTION get_retention_analytics(
    start_date DATE,
    end_date DATE,
    service_filter VARCHAR DEFAULT NULL
)
RETURNS TABLE (
    date DATE,
    service VARCHAR,
    new_scheduled INTEGER,
    new_showed INTEGER,
    new_noshows INTEGER,
    new_rescheduled INTEGER,
    existing_scheduled INTEGER,
    existing_showed INTEGER,
    existing_noshows INTEGER,
    existing_rescheduled INTEGER,
    client_reevaluation INTEGER,
    cafe_revenue DECIMAL,
    total_scheduled INTEGER,
    total_showed INTEGER,
    total_noshows INTEGER,
    show_rate DECIMAL,
    no_show_rate DECIMAL,
    retention_rate DECIMAL
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        ra.date,
        ra.service,
        ra.new_scheduled,
        ra.new_showed,
        ra.new_noshows,
        ra.new_rescheduled,
        ra.existing_scheduled,
        ra.existing_showed,
        ra.existing_noshows,
        ra.existing_rescheduled,
        ra.client_reevaluation,
        ra.cafe_revenue,
        -- Calculated fields
        (ra.new_scheduled + ra.existing_scheduled) AS total_scheduled,
        (ra.new_showed + ra.existing_showed) AS total_showed,
        (ra.new_noshows + ra.existing_noshows) AS total_noshows,
        -- Show rate calculation
        CASE 
            WHEN (ra.new_scheduled + ra.existing_scheduled) > 0 
            THEN ROUND(((ra.new_showed + ra.existing_showed)::DECIMAL / (ra.new_scheduled + ra.existing_scheduled)) * 100, 1)
            ELSE 0
        END AS show_rate,
        -- No-show rate calculation
        CASE 
            WHEN (ra.new_scheduled + ra.existing_scheduled) > 0 
            THEN ROUND(((ra.new_noshows + ra.existing_noshows)::DECIMAL / (ra.new_scheduled + ra.existing_scheduled)) * 100, 1)
            ELSE 0
        END AS no_show_rate,
        -- Retention rate calculation
        CASE 
            WHEN (ra.new_showed + ra.existing_showed) > 0 
            THEN ROUND((ra.existing_showed::DECIMAL / (ra.new_showed + ra.existing_showed)) * 100, 1)
            ELSE 0
        END AS retention_rate
    FROM retention_analytics ra
    WHERE ra.date >= start_date 
        AND ra.date <= end_date
        AND (service_filter IS NULL OR ra.service = service_filter)
    ORDER BY ra.date DESC, ra.service;
END;
$$ LANGUAGE plpgsql;

-- Function to upsert analytics data (insert or update)
CREATE OR REPLACE FUNCTION upsert_retention_analytics(
    p_date DATE,
    p_service VARCHAR,
    p_new_scheduled INTEGER DEFAULT 0,
    p_new_showed INTEGER DEFAULT 0,
    p_new_noshows INTEGER DEFAULT 0,
    p_new_rescheduled INTEGER DEFAULT 0,
    p_existing_scheduled INTEGER DEFAULT 0,
    p_existing_showed INTEGER DEFAULT 0,
    p_existing_noshows INTEGER DEFAULT 0,
    p_existing_rescheduled INTEGER DEFAULT 0,
    p_client_reevaluation INTEGER DEFAULT 0,
    p_cafe_revenue DECIMAL DEFAULT 0,
    p_created_by UUID DEFAULT NULL
)
RETURNS retention_analytics AS $$
DECLARE
    result retention_analytics;
BEGIN
    INSERT INTO retention_analytics (
        date, service, new_scheduled, new_showed, new_noshows, new_rescheduled,
        existing_scheduled, existing_showed, existing_noshows, existing_rescheduled,
        client_reevaluation, cafe_revenue, created_by
    ) VALUES (
        p_date, p_service, p_new_scheduled, p_new_showed, p_new_noshows, p_new_rescheduled,
        p_existing_scheduled, p_existing_showed, p_existing_noshows, p_existing_rescheduled,
        p_client_reevaluation, p_cafe_revenue, COALESCE(p_created_by, auth.uid())
    )
    ON CONFLICT (date, service) DO UPDATE SET
        new_scheduled = EXCLUDED.new_scheduled,
        new_showed = EXCLUDED.new_showed,
        new_noshows = EXCLUDED.new_noshows,
        new_rescheduled = EXCLUDED.new_rescheduled,
        existing_scheduled = EXCLUDED.existing_scheduled,
        existing_showed = EXCLUDED.existing_showed,
        existing_noshows = EXCLUDED.existing_noshows,
        existing_rescheduled = EXCLUDED.existing_rescheduled,
        client_reevaluation = EXCLUDED.client_reevaluation,
        cafe_revenue = EXCLUDED.cafe_revenue,
        updated_at = NOW()
    RETURNING * INTO result;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Grant permissions for public access (adjust as needed)
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT ALL ON retention_analytics TO authenticated;
GRANT ALL ON service_types TO authenticated;
GRANT ALL ON SEQUENCE retention_analytics_id_seq TO authenticated;
GRANT ALL ON SEQUENCE service_types_id_seq TO authenticated;

-- Create view for summary statistics
CREATE OR REPLACE VIEW retention_analytics_summary AS
SELECT 
    date,
    COUNT(DISTINCT service) as services_count,
    SUM(new_scheduled + existing_scheduled) as total_scheduled,
    SUM(new_showed + existing_showed) as total_showed,
    SUM(new_noshows + existing_noshows) as total_noshows,
    SUM(cafe_revenue) as total_revenue,
    CASE 
        WHEN SUM(new_scheduled + existing_scheduled) > 0 
        THEN ROUND((SUM(new_showed + existing_showed)::DECIMAL / SUM(new_scheduled + existing_scheduled)) * 100, 1)
        ELSE 0
    END as overall_show_rate,
    CASE 
        WHEN SUM(new_showed + existing_showed) > 0 
        THEN ROUND((SUM(existing_showed)::DECIMAL / SUM(new_showed + existing_showed)) * 100, 1)
        ELSE 0
    END as overall_retention_rate
FROM retention_analytics
GROUP BY date
ORDER BY date DESC;

GRANT SELECT ON retention_analytics_summary TO authenticated;

-- Sample data insert (for testing - remove in production)
-- INSERT INTO retention_analytics (date, service, new_scheduled, new_showed, new_noshows, cafe_revenue)
-- VALUES 
--     (CURRENT_DATE, 'chiro', 10, 8, 2, 150.00),
--     (CURRENT_DATE - INTERVAL '1 day', 'chiro', 12, 10, 2, 200.00),
--     (CURRENT_DATE, 'massage', 8, 7, 1, 100.00);

COMMENT ON TABLE retention_analytics IS 'Single source of truth for all patient retention analytics data';
COMMENT ON COLUMN retention_analytics.date IS 'The date for this analytics entry';
COMMENT ON COLUMN retention_analytics.service IS 'Service type code (chiro, massage, colon, iv, dry, lab)';
COMMENT ON FUNCTION upsert_retention_analytics IS 'Insert or update analytics data for a specific date and service';
COMMENT ON FUNCTION get_retention_analytics IS 'Retrieve analytics data with calculated metrics for a date range';