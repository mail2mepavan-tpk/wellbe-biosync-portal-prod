-- Create biosync_reports table if it doesn't exist
CREATE TABLE IF NOT EXISTS biosync_reports (
    id BIGSERIAL PRIMARY KEY,
    submission_id TEXT UNIQUE,
    patient_name TEXT,
    patient_email TEXT,
    patient_phone TEXT,
    patient_dob DATE,
    form_data JSONB,
    submission_source TEXT DEFAULT 'website',
    report_status TEXT DEFAULT 'pending',
    location TEXT,
    services TEXT[],
    archived BOOLEAN DEFAULT false,
    report_html TEXT,
    report_generated_at TIMESTAMPTZ,
    practitioner_notes TEXT,
    notes_updated_by TEXT,
    notes_updated_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_biosync_reports_email ON biosync_reports(patient_email);
CREATE INDEX IF NOT EXISTS idx_biosync_reports_created ON biosync_reports(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_biosync_reports_archived ON biosync_reports(archived);
CREATE INDEX IF NOT EXISTS idx_biosync_reports_submission_id ON biosync_reports(submission_id);

-- Enable RLS
ALTER TABLE biosync_reports ENABLE ROW LEVEL SECURITY;

-- Create policies for anon users to read non-archived reports
CREATE POLICY "Allow anon to read non-archived reports" ON biosync_reports
    FOR SELECT
    TO anon
    USING (archived = false);

-- Create policy for authenticated users to read all
CREATE POLICY "Allow authenticated to read all reports" ON biosync_reports
    FOR SELECT
    TO authenticated
    USING (true);

-- Create policy for service role to do everything
CREATE POLICY "Allow service role full access" ON biosync_reports
    FOR ALL
    TO service_role
    USING (true)
    WITH CHECK (true);

-- Create biosync_patients table
CREATE TABLE IF NOT EXISTS biosync_patients (
    id BIGSERIAL PRIMARY KEY,
    patient_id TEXT UNIQUE DEFAULT ('BWB-' || DATE_PART('year', NOW()) || '-' || LPAD(FLOOR(RANDOM() * 100000)::TEXT, 5, '0')),
    email TEXT UNIQUE,
    first_name TEXT,
    last_name TEXT,
    phone TEXT,
    dob DATE,
    address JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create biosync_blood_work table
CREATE TABLE IF NOT EXISTS biosync_blood_work (
    id BIGSERIAL PRIMARY KEY,
    patient_id TEXT REFERENCES biosync_patients(patient_id),
    test_date DATE,
    test_type TEXT,
    results JSONB,
    file_path TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create biosync_treatment_plans table
CREATE TABLE IF NOT EXISTS biosync_treatment_plans (
    id BIGSERIAL PRIMARY KEY,
    patient_id TEXT REFERENCES biosync_patients(patient_id),
    plan_data JSONB,
    status TEXT DEFAULT 'draft',
    created_by TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    activated_at TIMESTAMPTZ
);

-- Create biosync_notes_audit table
CREATE TABLE IF NOT EXISTS biosync_notes_audit (
    id BIGSERIAL PRIMARY KEY,
    report_id BIGINT,
    previous_notes TEXT,
    new_notes TEXT,
    updated_by TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create trigger to update timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_biosync_reports_updated_at BEFORE UPDATE ON biosync_reports
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_biosync_patients_updated_at BEFORE UPDATE ON biosync_patients
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();