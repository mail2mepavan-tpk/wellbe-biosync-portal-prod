-- ======================================================================
-- ACCOUNTING DATABASE SETUP - Migration 001
-- Creates comprehensive accounting database tables for Be Well
-- Version: 1.0.0
-- Date: 2025-09-04
-- ======================================================================

-- Create schema if not exists
CREATE SCHEMA IF NOT EXISTS accounting;

-- ======================================================================
-- 1. ACCOUNTING DAILY ENTRIES TABLE
-- Primary table for storing daily accounting entries
-- ======================================================================

CREATE TABLE IF NOT EXISTS accounting.daily_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entry_date DATE NOT NULL,
    location_id TEXT NOT NULL,
    location_name TEXT NOT NULL,
    
    -- Summary metrics
    total_patients INTEGER DEFAULT 0,
    new_patients INTEGER DEFAULT 0,
    returning_patients INTEGER DEFAULT 0,
    total_services INTEGER DEFAULT 0,
    
    -- Financial totals
    total_service_revenue DECIMAL(10,2) DEFAULT 0.00,
    total_tips DECIMAL(10,2) DEFAULT 0.00,
    total_cafe_sales DECIMAL(10,2) DEFAULT 0.00,
    total_retail_sales DECIMAL(10,2) DEFAULT 0.00,
    grand_total DECIMAL(10,2) DEFAULT 0.00,
    
    -- Daily notes
    daily_notes TEXT,
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT NOW(),
    created_by TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    updated_by TEXT,
    export_timestamp TIMESTAMPTZ,
    exported_by TEXT,
    
    -- Unique constraint to prevent duplicate entries
    CONSTRAINT unique_daily_entry UNIQUE(entry_date, location_id)
);

-- ======================================================================
-- 2. ACCOUNTING PATIENT ENTRIES TABLE
-- Detailed patient entries for each daily accounting record
-- ======================================================================

CREATE TABLE IF NOT EXISTS accounting.patient_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    daily_entry_id UUID NOT NULL REFERENCES accounting.daily_entries(id) ON DELETE CASCADE,
    
    -- Patient information
    patient_name TEXT NOT NULL,
    patient_phone TEXT,
    check_in_time TIME,
    is_new_patient BOOLEAN DEFAULT false,
    
    -- Additional info
    front_desk_comment TEXT,
    cardholder_name TEXT,
    
    -- Location
    location_id TEXT NOT NULL,
    location_name TEXT NOT NULL,
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    entry_date DATE NOT NULL,
    
    -- Index for performance
    INDEX idx_patient_date (entry_date),
    INDEX idx_patient_location (location_id),
    INDEX idx_patient_daily_entry (daily_entry_id)
);

-- ======================================================================
-- 3. ACCOUNTING SERVICE ENTRIES TABLE
-- Individual service records for each patient
-- ======================================================================

CREATE TABLE IF NOT EXISTS accounting.service_entries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_entry_id UUID NOT NULL REFERENCES accounting.patient_entries(id) ON DELETE CASCADE,
    daily_entry_id UUID NOT NULL REFERENCES accounting.daily_entries(id) ON DELETE CASCADE,
    
    -- Service details
    service_name TEXT NOT NULL,
    service_category TEXT,
    practitioner_id TEXT,
    practitioner_name TEXT,
    
    -- Treatment details
    treatment_time_minutes INTEGER,
    treatment_date DATE,
    
    -- Payment information
    payment_method TEXT,
    payment_date DATE,
    service_amount DECIMAL(10,2) DEFAULT 0.00,
    tip_amount DECIMAL(10,2) DEFAULT 0.00,
    total_amount DECIMAL(10,2) GENERATED ALWAYS AS (service_amount + tip_amount) STORED,
    
    -- Insurance information (if applicable)
    payer_name TEXT,
    insurance_claim_number TEXT,
    
    -- Notes
    accounting_notes TEXT,
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    entry_date DATE NOT NULL,
    
    -- Indexes for performance
    INDEX idx_service_date (entry_date),
    INDEX idx_service_practitioner (practitioner_id),
    INDEX idx_service_category (service_category),
    INDEX idx_service_payment (payment_method)
);

-- ======================================================================
-- 4. ACCOUNTING SUMMARIES TABLE
-- Pre-calculated summaries for reporting efficiency
-- ======================================================================

CREATE TABLE IF NOT EXISTS accounting.service_summaries (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    daily_entry_id UUID NOT NULL REFERENCES accounting.daily_entries(id) ON DELETE CASCADE,
    summary_type TEXT NOT NULL, -- 'service', 'practitioner', 'payment_method'
    summary_key TEXT NOT NULL,
    
    -- Metrics
    patient_count INTEGER DEFAULT 0,
    service_count INTEGER DEFAULT 0,
    total_revenue DECIMAL(10,2) DEFAULT 0.00,
    total_tips DECIMAL(10,2) DEFAULT 0.00,
    total_amount DECIMAL(10,2) DEFAULT 0.00,
    
    -- Additional data
    metadata JSONB,
    
    -- Date and location
    entry_date DATE NOT NULL,
    location_id TEXT NOT NULL,
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Unique constraint
    CONSTRAINT unique_summary UNIQUE(daily_entry_id, summary_type, summary_key),
    
    -- Indexes
    INDEX idx_summary_type (summary_type),
    INDEX idx_summary_date (entry_date),
    INDEX idx_summary_location (location_id)
);

-- ======================================================================
-- 5. ACCOUNTING PRACTITIONERS TABLE
-- Master list of practitioners for reference
-- ======================================================================

CREATE TABLE IF NOT EXISTS accounting.practitioners (
    id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    display_name TEXT NOT NULL,
    practitioner_type TEXT, -- 'doctor', 'nurse', 'therapist', etc.
    services JSONB, -- Array of services they can provide
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ======================================================================
-- 6. ACCOUNTING AUDIT LOG TABLE
-- Track all changes to accounting data
-- ======================================================================

CREATE TABLE IF NOT EXISTS accounting.audit_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    table_name TEXT NOT NULL,
    record_id UUID NOT NULL,
    action TEXT NOT NULL, -- 'INSERT', 'UPDATE', 'DELETE'
    changed_data JSONB,
    previous_data JSONB,
    changed_by TEXT,
    changed_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Indexes
    INDEX idx_audit_table (table_name),
    INDEX idx_audit_record (record_id),
    INDEX idx_audit_date (changed_at)
);

-- ======================================================================
-- 7. ACCOUNTING EXPORTS TABLE
-- Track all exports for audit trail
-- ======================================================================

CREATE TABLE IF NOT EXISTS accounting.export_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    export_date DATE NOT NULL,
    location_id TEXT NOT NULL,
    location_name TEXT NOT NULL,
    export_type TEXT NOT NULL, -- 'pdf', 'csv', 'email'
    
    -- Export details
    file_name TEXT,
    file_path TEXT,
    file_size INTEGER,
    
    -- Email details (if applicable)
    email_to TEXT,
    email_sent_at TIMESTAMPTZ,
    email_status TEXT,
    
    -- User info
    exported_by TEXT NOT NULL,
    exported_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Index
    INDEX idx_export_date (export_date),
    INDEX idx_export_location (location_id)
);

-- ======================================================================
-- VIEWS FOR REPORTING
-- ======================================================================

-- Daily summary view
CREATE OR REPLACE VIEW accounting.daily_summary_view AS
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
FROM accounting.daily_entries de
ORDER BY de.entry_date DESC, de.location_name;

-- Service detail view
CREATE OR REPLACE VIEW accounting.service_detail_view AS
SELECT 
    se.entry_date,
    pe.location_name,
    pe.check_in_time,
    pe.patient_name,
    pe.is_new_patient,
    se.service_name,
    se.practitioner_name,
    se.treatment_time_minutes,
    se.payment_method,
    se.payment_date,
    se.service_amount,
    se.tip_amount,
    se.total_amount,
    se.accounting_notes,
    pe.front_desk_comment
FROM accounting.service_entries se
JOIN accounting.patient_entries pe ON se.patient_entry_id = pe.id
ORDER BY se.entry_date DESC, pe.check_in_time;

-- Practitioner summary view
CREATE OR REPLACE VIEW accounting.practitioner_summary_view AS
SELECT 
    se.entry_date,
    pe.location_name,
    se.practitioner_name,
    COUNT(DISTINCT pe.id) as patient_count,
    COUNT(se.id) as service_count,
    SUM(se.service_amount) as total_revenue,
    SUM(se.tip_amount) as total_tips,
    SUM(se.total_amount) as total_amount
FROM accounting.service_entries se
JOIN accounting.patient_entries pe ON se.patient_entry_id = pe.id
WHERE se.practitioner_name IS NOT NULL
GROUP BY se.entry_date, pe.location_name, se.practitioner_name
ORDER BY se.entry_date DESC, total_amount DESC;

-- ======================================================================
-- INDEXES FOR PERFORMANCE
-- ======================================================================

CREATE INDEX idx_daily_entries_date_location ON accounting.daily_entries(entry_date, location_id);
CREATE INDEX idx_patient_entries_date_name ON accounting.patient_entries(entry_date, patient_name);
CREATE INDEX idx_service_entries_date_service ON accounting.service_entries(entry_date, service_name);

-- ======================================================================
-- ROW LEVEL SECURITY (Optional - can be enabled later)
-- ======================================================================

-- Enable RLS on all tables
-- ALTER TABLE accounting.daily_entries ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE accounting.patient_entries ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE accounting.service_entries ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE accounting.service_summaries ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE accounting.practitioners ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE accounting.audit_log ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE accounting.export_history ENABLE ROW LEVEL SECURITY;

-- ======================================================================
-- INITIAL DATA - Practitioners
-- ======================================================================

INSERT INTO accounting.practitioners (id, full_name, display_name, practitioner_type, services) VALUES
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

-- ======================================================================
-- FUNCTIONS
-- ======================================================================

-- Function to update timestamps
CREATE OR REPLACE FUNCTION accounting.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for updated_at
CREATE TRIGGER update_daily_entries_updated_at BEFORE UPDATE ON accounting.daily_entries
    FOR EACH ROW EXECUTE FUNCTION accounting.update_updated_at_column();

CREATE TRIGGER update_practitioners_updated_at BEFORE UPDATE ON accounting.practitioners
    FOR EACH ROW EXECUTE FUNCTION accounting.update_updated_at_column();

-- Function to audit changes
CREATE OR REPLACE FUNCTION accounting.audit_trigger_function()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        INSERT INTO accounting.audit_log (table_name, record_id, action, changed_data, changed_by)
        VALUES (TG_TABLE_NAME, NEW.id, 'INSERT', to_jsonb(NEW), current_user);
        RETURN NEW;
    ELSIF TG_OP = 'UPDATE' THEN
        INSERT INTO accounting.audit_log (table_name, record_id, action, changed_data, previous_data, changed_by)
        VALUES (TG_TABLE_NAME, NEW.id, 'UPDATE', to_jsonb(NEW), to_jsonb(OLD), current_user);
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        INSERT INTO accounting.audit_log (table_name, record_id, action, previous_data, changed_by)
        VALUES (TG_TABLE_NAME, OLD.id, 'DELETE', to_jsonb(OLD), current_user);
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Create audit triggers (optional - can be enabled as needed)
-- CREATE TRIGGER audit_daily_entries AFTER INSERT OR UPDATE OR DELETE ON accounting.daily_entries
--     FOR EACH ROW EXECUTE FUNCTION accounting.audit_trigger_function();

-- CREATE TRIGGER audit_patient_entries AFTER INSERT OR UPDATE OR DELETE ON accounting.patient_entries
--     FOR EACH ROW EXECUTE FUNCTION accounting.audit_trigger_function();

-- CREATE TRIGGER audit_service_entries AFTER INSERT OR UPDATE OR DELETE ON accounting.service_entries
--     FOR EACH ROW EXECUTE FUNCTION accounting.audit_trigger_function();

-- ======================================================================
-- GRANT PERMISSIONS (adjust as needed)
-- ======================================================================

-- Grant usage on schema
GRANT USAGE ON SCHEMA accounting TO authenticated;
GRANT USAGE ON SCHEMA accounting TO service_role;

-- Grant permissions on tables
GRANT SELECT, INSERT, UPDATE ON ALL TABLES IN SCHEMA accounting TO authenticated;
GRANT ALL ON ALL TABLES IN SCHEMA accounting TO service_role;

-- Grant permissions on sequences
GRANT USAGE ON ALL SEQUENCES IN SCHEMA accounting TO authenticated;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA accounting TO service_role;

-- ======================================================================
-- END OF MIGRATION
-- ======================================================================