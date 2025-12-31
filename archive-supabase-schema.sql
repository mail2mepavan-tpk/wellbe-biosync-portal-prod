-- Supabase Schema for BeWell Archives
-- This will store 2+ years of daily archives with no size limitations

-- Create archives table
CREATE TABLE IF NOT EXISTS archives (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    archive_date DATE NOT NULL,
    location TEXT NOT NULL DEFAULT 'ALL_LOCATIONS',
    archive_type TEXT NOT NULL DEFAULT 'accounting_archive',
    data JSONB NOT NULL,
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    created_by TEXT,
    
    -- Ensure unique archives per date/location/type
    UNIQUE(archive_date, location, archive_type)
);

-- Create indexes for fast retrieval
CREATE INDEX idx_archives_date ON archives(archive_date DESC);
CREATE INDEX idx_archives_location ON archives(location);
CREATE INDEX idx_archives_type ON archives(archive_type);
CREATE INDEX idx_archives_created_at ON archives(created_at DESC);

-- Enable Row Level Security
ALTER TABLE archives ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- All authenticated users can read archives
CREATE POLICY "Users can read archives"
ON archives
FOR SELECT
TO authenticated
USING (true);

-- Only staff with appropriate roles can create archives
CREATE POLICY "Staff can create archives"
ON archives
FOR INSERT
TO authenticated
WITH CHECK (
    auth.jwt() ->> 'email' IN (
        SELECT email FROM users 
        WHERE role IN ('admin', 'manager', 'staff', 'accounting')
    )
);

-- Only admins can update archives
CREATE POLICY "Admins can update archives"
ON archives
FOR UPDATE
TO authenticated
USING (
    auth.jwt() ->> 'email' IN (
        SELECT email FROM users WHERE role = 'admin'
    )
);

-- Only admins can delete archives (but they shouldn't!)
CREATE POLICY "Admins can delete archives"
ON archives
FOR DELETE
TO authenticated
USING (
    auth.jwt() ->> 'email' IN (
        SELECT email FROM users WHERE role = 'admin'
    )
);

-- Create a function to clean up archives older than 2 years
CREATE OR REPLACE FUNCTION cleanup_old_archives()
RETURNS void AS $$
BEGIN
    DELETE FROM archives 
    WHERE archive_date < CURRENT_DATE - INTERVAL '2 years';
END;
$$ LANGUAGE plpgsql;

-- Optional: Create a cron job to run cleanup monthly (requires pg_cron extension)
-- SELECT cron.schedule('cleanup-old-archives', '0 0 1 * *', 'SELECT cleanup_old_archives();');

-- Archive types we'll support
COMMENT ON TABLE archives IS 'Stores daily archives for all BeWell locations. Retains data for 2 years.';
COMMENT ON COLUMN archives.archive_type IS 'Types: accounting_archive, accounting_export, daily_report, patient_checkins';
COMMENT ON COLUMN archives.location IS 'Values: ALL_LOCATIONS, Birmingham, Berkley, UWM';
COMMENT ON COLUMN archives.data IS 'The actual archive data in JSON format';
COMMENT ON COLUMN archives.metadata IS 'Additional info like counts, totals, version, etc.';