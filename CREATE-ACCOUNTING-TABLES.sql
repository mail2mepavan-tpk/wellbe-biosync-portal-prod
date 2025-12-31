-- ======================================================================
-- CREATE ACCOUNTING TABLES IN PUBLIC SCHEMA
-- Run this SQL in your Supabase SQL Editor to set up the accounting system
-- ======================================================================

-- 1. Daily Entries Table
CREATE TABLE IF NOT EXISTS accounting_daily_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entry_date DATE NOT NULL,
    location_id TEXT NOT NULL,
    location_name TEXT NOT NULL,
    total_patients INTEGER DEFAULT 0,
    new_patients INTEGER DEFAULT 0,
    returning_patients INTEGER DEFAULT 0,
    total_services INTEGER DEFAULT 0,
    total_service_revenue DECIMAL(10,2) DEFAULT 0.00,
    total_tips DECIMAL(10,2) DEFAULT 0.00,
    total_cafe_sales DECIMAL(10,2) DEFAULT 0.00,
    total_retail_sales DECIMAL(10,2) DEFAULT 0.00,
    grand_total DECIMAL(10,2) DEFAULT 0.00,
    daily_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    created_by TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    updated_by TEXT,
    export_timestamp TIMESTAMPTZ,
    exported_by TEXT,
    CONSTRAINT unique_daily_entry UNIQUE(entry_date, location_id)
);

-- 2. Patient Entries Table
CREATE TABLE IF NOT EXISTS accounting_patient_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    daily_entry_id UUID NOT NULL REFERENCES accounting_daily_entries(id) ON DELETE CASCADE,
    patient_name TEXT NOT NULL,
    patient_phone TEXT,
    check_in_time TIME,
    is_new_patient BOOLEAN DEFAULT false,
    front_desk_comment TEXT,
    cardholder_name TEXT,
    location_id TEXT NOT NULL,
    location_name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    entry_date DATE NOT NULL
);

-- 3. Service Entries Table
CREATE TABLE IF NOT EXISTS accounting_service_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_entry_id UUID NOT NULL REFERENCES accounting_patient_entries(id) ON DELETE CASCADE,
    daily_entry_id UUID NOT NULL REFERENCES accounting_daily_entries(id) ON DELETE CASCADE,
    service_name TEXT NOT NULL,
    service_category TEXT,
    practitioner_id TEXT,
    practitioner_name TEXT,
    treatment_time_minutes INTEGER,
    treatment_date DATE,
    payment_method TEXT,
    payment_date DATE,
    service_amount DECIMAL(10,2) DEFAULT 0.00,
    tip_amount DECIMAL(10,2) DEFAULT 0.00,
    total_amount DECIMAL(10,2) GENERATED ALWAYS AS (service_amount + tip_amount) STORED,
    payer_name TEXT,
    insurance_claim_number TEXT,
    accounting_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    entry_date DATE NOT NULL
);

-- 4. Service Summaries Table
CREATE TABLE IF NOT EXISTS accounting_service_summaries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    daily_entry_id UUID NOT NULL REFERENCES accounting_daily_entries(id) ON DELETE CASCADE,
    summary_type TEXT NOT NULL,
    summary_key TEXT NOT NULL,
    patient_count INTEGER DEFAULT 0,
    service_count INTEGER DEFAULT 0,
    total_revenue DECIMAL(10,2) DEFAULT 0.00,
    total_tips DECIMAL(10,2) DEFAULT 0.00,
    total_amount DECIMAL(10,2) DEFAULT 0.00,
    metadata JSONB,
    entry_date DATE NOT NULL,
    location_id TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT unique_summary UNIQUE(daily_entry_id, summary_type, summary_key)
);

-- 5. Practitioners Table
CREATE TABLE IF NOT EXISTS accounting_practitioners (
    id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    display_name TEXT NOT NULL,
    practitioner_type TEXT,
    services JSONB,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Export History Table
CREATE TABLE IF NOT EXISTS accounting_export_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    export_date DATE NOT NULL,
    location_id TEXT NOT NULL,
    location_name TEXT NOT NULL,
    export_type TEXT NOT NULL,
    file_name TEXT,
    file_path TEXT,
    file_size INTEGER,
    email_to TEXT,
    email_sent_at TIMESTAMPTZ,
    email_status TEXT,
    exported_by TEXT NOT NULL,
    exported_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_accounting_daily_date ON accounting_daily_entries(entry_date);
CREATE INDEX IF NOT EXISTS idx_accounting_daily_location ON accounting_daily_entries(location_id);
CREATE INDEX IF NOT EXISTS idx_accounting_patient_date ON accounting_patient_entries(entry_date);
CREATE INDEX IF NOT EXISTS idx_accounting_patient_daily ON accounting_patient_entries(daily_entry_id);
CREATE INDEX IF NOT EXISTS idx_accounting_service_date ON accounting_service_entries(entry_date);
CREATE INDEX IF NOT EXISTS idx_accounting_service_practitioner ON accounting_service_entries(practitioner_id);
CREATE INDEX IF NOT EXISTS idx_accounting_summary_type ON accounting_service_summaries(summary_type);
CREATE INDEX IF NOT EXISTS idx_accounting_summary_date ON accounting_service_summaries(entry_date);

-- Insert default practitioners
INSERT INTO accounting_practitioners (id, full_name, display_name, practitioner_type, services) VALUES
('dr_silvio', 'Dr. Silvio Cozzetto', 'Dr. Silvio Cozzetto', 'doctor', '["Chiropractic", "Dry Needling", "Colon Hydrotherapy", "BioSync Consultation", "Total Transformation Visit"]'::jsonb),
('dr_kenneth', 'Dr. Kenneth Bahoora', 'Dr. Kenneth Bahoora', 'doctor', '["Chiropractic", "Dry Needling"]'::jsonb),
('dr_melanie', 'Dr. Melanie', 'Dr. Melanie', 'doctor', '["Chiropractic", "Dry Needling"]'::jsonb),
('pontip', 'PONTIP', 'PONTIP', 'therapist', '["Massage", "Cupping"]'::jsonb),
('dim', 'DIM', 'DIM', 'therapist', '["Massage"]'::jsonb),
('supranee', 'SUPRANEE', 'SUPRANEE', 'therapist', '["Massage"]'::jsonb),
('noi', 'NOI', 'NOI', 'therapist', '["Massage"]'::jsonb),
('marisa', 'Marisa (Nurse)', 'Marisa (Nurse)', 'nurse', '["IV Therapy", "Blood Work", "Shots", "Injections", "Vitamin Injections", "Blood Labs"]'::jsonb)
ON CONFLICT (id) DO UPDATE SET 
    full_name = EXCLUDED.full_name,
    display_name = EXCLUDED.display_name,
    practitioner_type = EXCLUDED.practitioner_type,
    services = EXCLUDED.services,
    updated_at = NOW();

-- Create views for reporting
CREATE OR REPLACE VIEW accounting_daily_summary_view AS
SELECT 
    de.entry_date,
    de.location_name,
    de.total_patients,
    de.new_patients,
    de.returning_patients,
    de.total_services,
    de.total_service_revenue,
    de.total_tips,
    de.total_cafe_sales,
    de.total_retail_sales,
    de.grand_total,
    de.daily_notes,
    de.created_at,
    de.exported_by,
    de.export_timestamp
FROM accounting_daily_entries de
ORDER BY de.entry_date DESC, de.location_name;

CREATE OR REPLACE VIEW accounting_practitioner_summary_view AS
SELECT 
    se.entry_date,
    pe.location_name,
    se.practitioner_name,
    COUNT(DISTINCT pe.id) as patient_count,
    COUNT(se.id) as service_count,
    SUM(se.service_amount) as total_revenue,
    SUM(se.tip_amount) as total_tips,
    SUM(se.total_amount) as total_amount
FROM accounting_service_entries se
JOIN accounting_patient_entries pe ON se.patient_entry_id = pe.id
WHERE se.practitioner_name IS NOT NULL
GROUP BY se.entry_date, pe.location_name, se.practitioner_name
ORDER BY se.entry_date DESC, total_amount DESC;

-- Disable RLS for anon access (the app uses anon key)
ALTER TABLE accounting_daily_entries DISABLE ROW LEVEL SECURITY;
ALTER TABLE accounting_patient_entries DISABLE ROW LEVEL SECURITY;
ALTER TABLE accounting_service_entries DISABLE ROW LEVEL SECURITY;
ALTER TABLE accounting_service_summaries DISABLE ROW LEVEL SECURITY;
ALTER TABLE accounting_practitioners DISABLE ROW LEVEL SECURITY;
ALTER TABLE accounting_export_history DISABLE ROW LEVEL SECURITY;

-- Grant permissions to anon role
GRANT SELECT, INSERT, UPDATE, DELETE ON accounting_daily_entries TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON accounting_patient_entries TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON accounting_service_entries TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON accounting_service_summaries TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON accounting_practitioners TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON accounting_export_history TO anon;
GRANT SELECT ON accounting_daily_summary_view TO anon;
GRANT SELECT ON accounting_practitioner_summary_view TO anon;

-- Success message
DO $$
BEGIN
    RAISE NOTICE 'Accounting tables created successfully!';
END $$;