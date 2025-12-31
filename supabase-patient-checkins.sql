-- PATIENT CHECK-INS MIGRATION TO SUPABASE
-- This creates the cloud storage for patient check-ins

-- Drop existing table if it exists
DROP TABLE IF EXISTS public.patient_checkins CASCADE;

-- Create the patient check-ins table
CREATE TABLE public.patient_checkins (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_name TEXT NOT NULL,
    phone_number TEXT NOT NULL,
    service TEXT NOT NULL,
    check_in_time TIMESTAMP WITH TIME ZONE NOT NULL,
    location TEXT DEFAULT 'Birmingham',
    status TEXT DEFAULT 'waiting',
    wait_time INTEGER DEFAULT 0,
    comments TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    check_in_date DATE GENERATED ALWAYS AS (DATE(check_in_time)) STORED,
    is_deleted BOOLEAN DEFAULT FALSE
);

-- Add table comment
COMMENT ON TABLE public.patient_checkins IS 'Patient check-in records for all locations';

-- Create indexes for better performance
CREATE INDEX idx_checkins_date ON public.patient_checkins(check_in_date);
CREATE INDEX idx_checkins_location ON public.patient_checkins(location);
CREATE INDEX idx_checkins_status ON public.patient_checkins(status);
CREATE INDEX idx_checkins_phone ON public.patient_checkins(phone_number);
CREATE INDEX idx_checkins_created_at ON public.patient_checkins(created_at DESC);
CREATE INDEX idx_checkins_location_date_status ON public.patient_checkins(location, check_in_date, status) WHERE is_deleted = FALSE;

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_checkins_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update updated_at
CREATE TRIGGER update_checkins_updated_at
    BEFORE UPDATE ON public.patient_checkins
    FOR EACH ROW
    EXECUTE FUNCTION public.update_checkins_updated_at_column();

-- Enable Row Level Security
ALTER TABLE public.patient_checkins ENABLE ROW LEVEL SECURITY;

-- Drop all existing policies
DROP POLICY IF EXISTS "Allow anonymous select" ON public.patient_checkins;
DROP POLICY IF EXISTS "Allow anonymous insert" ON public.patient_checkins;
DROP POLICY IF EXISTS "Allow anonymous update" ON public.patient_checkins;
DROP POLICY IF EXISTS "Allow anonymous delete" ON public.patient_checkins;

-- Create policies for anonymous access (for kiosk and dashboard)
CREATE POLICY "Allow anonymous select" ON public.patient_checkins
    FOR SELECT
    USING (is_deleted = FALSE);

CREATE POLICY "Allow anonymous insert" ON public.patient_checkins
    FOR INSERT
    WITH CHECK (true);

CREATE POLICY "Allow anonymous update" ON public.patient_checkins
    FOR UPDATE
    USING (true)
    WITH CHECK (true);

CREATE POLICY "Allow anonymous delete" ON public.patient_checkins
    FOR DELETE
    USING (true);

-- Grant permissions to anonymous role (for kiosk access)
GRANT ALL ON public.patient_checkins TO anon;
GRANT USAGE ON SCHEMA public TO anon;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO anon;

-- Also grant to authenticated role
GRANT ALL ON public.patient_checkins TO authenticated;
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Create a view for today's active check-ins (non-deleted)
CREATE OR REPLACE VIEW public.todays_checkins AS
SELECT 
    id,
    patient_name,
    phone_number,
    service,
    check_in_time,
    location,
    status,
    wait_time,
    comments,
    created_at,
    updated_at
FROM public.patient_checkins
WHERE is_deleted = FALSE
    AND check_in_date = CURRENT_DATE
ORDER BY check_in_time DESC;

-- Grant permissions on the view
GRANT SELECT ON public.todays_checkins TO anon;
GRANT SELECT ON public.todays_checkins TO authenticated;

-- Create archive table for historical data
CREATE TABLE IF NOT EXISTS public.patient_checkins_archive (
    id UUID PRIMARY KEY,
    patient_name TEXT NOT NULL,
    phone_number TEXT NOT NULL,
    service TEXT NOT NULL,
    check_in_time TIMESTAMP WITH TIME ZONE NOT NULL,
    location TEXT,
    status TEXT,
    wait_time INTEGER,
    comments TEXT,
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE,
    archived_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    archived_date DATE NOT NULL
);

-- Create index on archive table
CREATE INDEX idx_archive_date ON public.patient_checkins_archive(archived_date);
CREATE INDEX idx_archive_location ON public.patient_checkins_archive(location);

-- Grant permissions on archive table
GRANT ALL ON public.patient_checkins_archive TO anon;
GRANT ALL ON public.patient_checkins_archive TO authenticated;

-- Function to archive old check-ins (can be called at end of day)
CREATE OR REPLACE FUNCTION public.archive_old_checkins(days_to_keep INTEGER DEFAULT 7)
RETURNS INTEGER AS $$
DECLARE
    archived_count INTEGER;
BEGIN
    -- Insert old records into archive
    INSERT INTO public.patient_checkins_archive (
        id, patient_name, phone_number, service, check_in_time,
        location, status, wait_time, comments, created_at, updated_at, archived_date
    )
    SELECT 
        id, patient_name, phone_number, service, check_in_time,
        location, status, wait_time, comments, created_at, updated_at, check_in_date
    FROM public.patient_checkins
    WHERE check_in_date < CURRENT_DATE - INTERVAL '1 day' * days_to_keep
        AND is_deleted = FALSE;
    
    -- Get count of archived records
    GET DIAGNOSTICS archived_count = ROW_COUNT;
    
    -- Mark old records as deleted in main table
    UPDATE public.patient_checkins
    SET is_deleted = TRUE
    WHERE check_in_date < CURRENT_DATE - INTERVAL '1 day' * days_to_keep
        AND is_deleted = FALSE;
    
    RETURN archived_count;
END;
$$ LANGUAGE plpgsql;

-- Add check constraint for valid status values
ALTER TABLE public.patient_checkins 
ADD CONSTRAINT valid_checkin_status 
CHECK (status IN ('waiting', 'in_treatment', 'completed', 'cancelled'));

-- Add check constraint for valid locations
ALTER TABLE public.patient_checkins 
ADD CONSTRAINT valid_checkin_location 
CHECK (location IN ('Birmingham', 'Berkley', 'UWM'));

-- Insert a test check-in to verify everything works
INSERT INTO public.patient_checkins (
    patient_name, phone_number, service, check_in_time, location, status
) VALUES (
    'Test Patient', '248-555-0123', 'Chiropractic', NOW(), 'Birmingham', 'waiting'
);

-- Verify the setup
SELECT 
    'Setup complete! Patient check-ins table created successfully.' as status,
    COUNT(*) as test_checkins_created
FROM public.patient_checkins;