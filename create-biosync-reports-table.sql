-- Create biosync_reports table for storing BioSync form submissions and AI reports
-- Run this in Supabase SQL Editor

CREATE TABLE IF NOT EXISTS biosync_reports (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Form submission data
    form_data JSONB NOT NULL,
    
    -- Patient information (extracted for easier querying)
    patient_name TEXT NOT NULL,
    patient_email TEXT NOT NULL,
    patient_phone TEXT,
    patient_dob DATE,
    
    -- Report data
    report_html TEXT,
    report_generated_at TIMESTAMP WITH TIME ZONE,
    report_status TEXT DEFAULT 'pending', -- pending, generated, failed
    
    -- Metadata
    submission_source TEXT DEFAULT 'website', -- website, manual, import
    viewed_at TIMESTAMP WITH TIME ZONE,
    archived BOOLEAN DEFAULT FALSE,
    notes TEXT
);

-- Create indexes for better performance
CREATE INDEX idx_biosync_reports_patient_email ON biosync_reports(patient_email);
CREATE INDEX idx_biosync_reports_created_at ON biosync_reports(created_at DESC);
CREATE INDEX idx_biosync_reports_status ON biosync_reports(report_status);
CREATE INDEX idx_biosync_reports_archived ON biosync_reports(archived);

-- Enable Row Level Security
ALTER TABLE biosync_reports ENABLE ROW LEVEL SECURITY;

-- Create policy for authenticated users (staff) to view all reports
CREATE POLICY "Staff can view all biosync reports" ON biosync_reports
    FOR SELECT
    USING (auth.role() = 'authenticated');

-- Create policy for authenticated users (staff) to update reports
CREATE POLICY "Staff can update biosync reports" ON biosync_reports
    FOR UPDATE
    USING (auth.role() = 'authenticated');

-- Create policy for service role (API) to insert reports
CREATE POLICY "Service role can insert biosync reports" ON biosync_reports
    FOR INSERT
    WITH CHECK (TRUE);

-- Create policy for authenticated users (admin) to delete reports
CREATE POLICY "Admin can delete biosync reports" ON biosync_reports
    FOR DELETE
    USING (auth.role() = 'authenticated');

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_biosync_reports_updated_at 
    BEFORE UPDATE ON biosync_reports 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();