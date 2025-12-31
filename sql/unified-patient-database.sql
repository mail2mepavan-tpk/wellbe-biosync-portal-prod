-- Be Well Unified Patient/Client Database
-- This creates a comprehensive patient management system for ALL Be Well services
-- Last Updated: August 7, 2025

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==========================================
-- MAIN PATIENTS TABLE
-- ==========================================
-- This is the master patient table for ALL Be Well services
CREATE TABLE IF NOT EXISTS public.patients (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id TEXT UNIQUE NOT NULL, -- Format: BWL-YYYY-XXXXX (e.g., BWL-2025-00001)
    
    -- Basic Information (Required)
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    
    -- Address Information
    address TEXT,
    city TEXT,
    state TEXT,
    zip_code TEXT,
    
    -- First Visit Information
    first_visit_date DATE,
    first_visit_location TEXT, -- Birmingham, Berkley, UWM
    
    -- System fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    status TEXT DEFAULT 'active' -- active, inactive, archived
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_patients_email ON public.patients(email);
CREATE INDEX IF NOT EXISTS idx_patients_phone ON public.patients(phone);
CREATE INDEX IF NOT EXISTS idx_patients_name ON public.patients(last_name, first_name);
CREATE INDEX IF NOT EXISTS idx_patients_patient_id ON public.patients(patient_id);

-- ==========================================
-- PATIENT NOTES TABLE
-- ==========================================
-- Stores all notes related to patients
CREATE TABLE IF NOT EXISTS public.patient_notes (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE,
    note_type TEXT NOT NULL, -- 'general', 'clinical', 'billing', 'scheduling', 'treatment'
    note_text TEXT NOT NULL,
    note_date DATE DEFAULT CURRENT_DATE,
    
    -- Who created the note
    created_by TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Optional fields
    is_important BOOLEAN DEFAULT false,
    is_private BOOLEAN DEFAULT false, -- Only visible to certain roles
    related_service TEXT, -- Which service this note relates to
    
    -- For follow-up tracking
    requires_followup BOOLEAN DEFAULT false,
    followup_date DATE,
    followup_completed BOOLEAN DEFAULT false
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_patient_notes_patient_id ON public.patient_notes(patient_id);
CREATE INDEX IF NOT EXISTS idx_patient_notes_date ON public.patient_notes(note_date DESC);
CREATE INDEX IF NOT EXISTS idx_patient_notes_type ON public.patient_notes(note_type);

-- ==========================================
-- PATIENT SERVICES TABLE
-- ==========================================
-- Tracks which services each patient has received or is interested in
CREATE TABLE IF NOT EXISTS public.patient_services (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE,
    service_name TEXT NOT NULL,
    service_category TEXT NOT NULL, -- 'chiropractic', 'wellness', 'aesthetic', 'diagnostic'
    
    -- Service status
    status TEXT DEFAULT 'interested', -- 'interested', 'active', 'completed', 'discontinued'
    
    -- Dates
    first_service_date DATE,
    last_service_date DATE,
    next_scheduled_date DATE,
    
    -- Provider information
    primary_provider TEXT,
    
    -- Notes specific to this service
    service_notes TEXT,
    
    -- System fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_patient_services_patient_id ON public.patient_services(patient_id);
CREATE INDEX IF NOT EXISTS idx_patient_services_service ON public.patient_services(service_name);
CREATE INDEX IF NOT EXISTS idx_patient_services_status ON public.patient_services(status);

-- ==========================================
-- PATIENT UPLOADS TABLE
-- ==========================================
-- Stores all uploaded documents for patients
CREATE TABLE IF NOT EXISTS public.patient_uploads (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE,
    
    -- File information
    file_name TEXT NOT NULL,
    file_type TEXT NOT NULL, -- 'lab_results', 'insurance', 'consent', 'intake', 'imaging', 'other'
    file_url TEXT NOT NULL,
    file_size INTEGER,
    mime_type TEXT,
    
    -- Metadata
    upload_date DATE DEFAULT CURRENT_DATE,
    description TEXT,
    
    -- For lab results
    is_lab_result BOOLEAN DEFAULT false,
    lab_date DATE,
    lab_provider TEXT,
    
    -- System fields
    uploaded_by TEXT NOT NULL,
    uploaded_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_patient_uploads_patient_id ON public.patient_uploads(patient_id);
CREATE INDEX IF NOT EXISTS idx_patient_uploads_type ON public.patient_uploads(file_type);
CREATE INDEX IF NOT EXISTS idx_patient_uploads_date ON public.patient_uploads(upload_date DESC);

-- ==========================================
-- SERVICE DEFINITIONS TABLE
-- ==========================================
-- Master list of all services offered at Be Well
CREATE TABLE IF NOT EXISTS public.services (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    service_name TEXT UNIQUE NOT NULL,
    service_category TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    typical_duration INTEGER, -- in minutes
    requires_provider BOOLEAN DEFAULT true,
    
    -- Pricing info (optional)
    standard_price DECIMAL(10,2),
    
    -- System fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert all Be Well services
INSERT INTO public.services (service_name, service_category, description) VALUES
    -- Chiropractic Services
    ('Chiropractic Adjustment', 'chiropractic', 'Spinal manipulation and adjustment'),
    ('Chiropractic Consultation', 'chiropractic', 'Initial consultation and examination'),
    ('Chiropractic Maintenance', 'chiropractic', 'Regular maintenance adjustments'),
    
    -- Massage & Bodywork
    ('Massage Therapy', 'bodywork', 'Therapeutic massage'),
    ('Deep Tissue Massage', 'bodywork', 'Deep tissue therapeutic massage'),
    ('Cupping', 'bodywork', 'Traditional cupping therapy'),
    ('Dry Needling', 'bodywork', 'Trigger point dry needling'),
    
    -- IV & Injection Therapies
    ('IV Vitamin Therapy', 'wellness', 'Intravenous vitamin infusion'),
    ('Vitamin Injection', 'wellness', 'Intramuscular vitamin injection'),
    ('B12 Injection', 'wellness', 'Vitamin B12 injection'),
    ('Peptide Therapy', 'wellness', 'Peptide hormone therapy'),
    
    -- Diagnostic Services
    ('Blood Labs', 'diagnostic', 'Comprehensive blood work'),
    ('Hormone Testing', 'diagnostic', 'Hormone panel testing'),
    ('Food Sensitivity Testing', 'diagnostic', 'Food allergy and sensitivity testing'),
    ('Micronutrient Testing', 'diagnostic', 'Vitamin and mineral testing'),
    
    -- Wellness Services
    ('Colon Hydrotherapy', 'wellness', 'Colon cleansing therapy'),
    ('Red Light Therapy', 'wellness', 'Photobiomodulation therapy'),
    ('Compression Therapy', 'wellness', 'Pneumatic compression therapy'),
    ('Electric Stim Therapy', 'wellness', 'Electrical stimulation therapy'),
    
    -- Comprehensive Programs
    ('BioSync Consultation', 'program', 'Comprehensive health assessment and planning'),
    ('Total Transformation', 'program', '12-week comprehensive wellness program'),
    ('Weight Loss Program', 'program', 'Medical weight loss program'),
    ('Hormone Optimization', 'program', 'Hormone balancing program'),
    
    -- Other Services
    ('Nutrition Consultation', 'wellness', 'Nutritional counseling'),
    ('Supplement Consultation', 'wellness', 'Supplement recommendations'),
    ('Corporate Wellness', 'program', 'Corporate wellness programs')
ON CONFLICT (service_name) DO NOTHING;

-- ==========================================
-- PATIENT VISITS TABLE
-- ==========================================
-- Tracks all patient visits to any Be Well location
CREATE TABLE IF NOT EXISTS public.patient_visits (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE,
    visit_date DATE NOT NULL,
    visit_time TIME,
    location TEXT NOT NULL, -- Birmingham, Berkley, UWM
    
    -- Services provided during this visit
    services_provided TEXT[], -- Array of service names
    primary_provider TEXT,
    
    -- Visit details
    visit_type TEXT, -- 'scheduled', 'walk-in', 'emergency'
    visit_reason TEXT,
    visit_notes TEXT,
    
    -- Billing
    total_charge DECIMAL(10,2),
    payment_status TEXT DEFAULT 'pending', -- 'pending', 'paid', 'partial', 'insurance'
    
    -- System fields
    checked_in_at TIMESTAMPTZ,
    checked_out_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_patient_visits_patient_id ON public.patient_visits(patient_id);
CREATE INDEX IF NOT EXISTS idx_patient_visits_date ON public.patient_visits(visit_date DESC);
CREATE INDEX IF NOT EXISTS idx_patient_visits_location ON public.patient_visits(location);

-- ==========================================
-- PATIENT CONTACT LOG
-- ==========================================
-- Tracks all communications with patients
CREATE TABLE IF NOT EXISTS public.patient_contact_log (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE,
    contact_date TIMESTAMPTZ DEFAULT NOW(),
    contact_type TEXT NOT NULL, -- 'phone', 'email', 'text', 'in-person'
    contact_reason TEXT NOT NULL, -- 'appointment_reminder', 'follow_up', 'billing', 'general'
    contact_notes TEXT,
    contacted_by TEXT NOT NULL,
    
    -- Response tracking
    patient_responded BOOLEAN DEFAULT false,
    response_date TIMESTAMPTZ,
    response_notes TEXT
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_patient_contact_log_patient_id ON public.patient_contact_log(patient_id);
CREATE INDEX IF NOT EXISTS idx_patient_contact_log_date ON public.patient_contact_log(contact_date DESC);

-- ==========================================
-- ENABLE ROW LEVEL SECURITY
-- ==========================================
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patient_contact_log ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- RLS POLICIES
-- ==========================================
-- Allow all authenticated users to work with patient data
CREATE POLICY "Staff can manage patients" ON public.patients
    FOR ALL TO authenticated
    USING (true);

CREATE POLICY "Staff can manage patient notes" ON public.patient_notes
    FOR ALL TO authenticated
    USING (true);

CREATE POLICY "Staff can manage patient services" ON public.patient_services
    FOR ALL TO authenticated
    USING (true);

CREATE POLICY "Staff can manage patient uploads" ON public.patient_uploads
    FOR ALL TO authenticated
    USING (true);

CREATE POLICY "Staff can manage patient visits" ON public.patient_visits
    FOR ALL TO authenticated
    USING (true);

CREATE POLICY "Staff can manage contact log" ON public.patient_contact_log
    FOR ALL TO authenticated
    USING (true);

-- Also allow anon for Netlify functions
CREATE POLICY "Anon can access patients" ON public.patients
    FOR ALL TO anon
    USING (true);

CREATE POLICY "Anon can access patient notes" ON public.patient_notes
    FOR ALL TO anon
    USING (true);

CREATE POLICY "Anon can access patient services" ON public.patient_services
    FOR ALL TO anon
    USING (true);

CREATE POLICY "Anon can access patient uploads" ON public.patient_uploads
    FOR ALL TO anon
    USING (true);

CREATE POLICY "Anon can access patient visits" ON public.patient_visits
    FOR ALL TO anon
    USING (true);

CREATE POLICY "Anon can access contact log" ON public.patient_contact_log
    FOR ALL TO anon
    USING (true);

-- ==========================================
-- HELPER FUNCTIONS
-- ==========================================
-- Function to generate next patient ID
CREATE OR REPLACE FUNCTION generate_patient_id()
RETURNS TEXT AS $$
DECLARE
    current_year TEXT;
    last_number INTEGER;
    new_number TEXT;
BEGIN
    current_year := TO_CHAR(CURRENT_DATE, 'YYYY');
    
    -- Get the last patient number for this year
    SELECT COALESCE(MAX(CAST(SUBSTRING(patient_id FROM 10 FOR 5) AS INTEGER)), 0)
    INTO last_number
    FROM patients
    WHERE patient_id LIKE 'BWL-' || current_year || '-%';
    
    -- Increment and format
    new_number := LPAD((last_number + 1)::TEXT, 5, '0');
    
    RETURN 'BWL-' || current_year || '-' || new_number;
END;
$$ LANGUAGE plpgsql;

-- ==========================================
-- TRIGGERS
-- ==========================================
-- Auto-generate patient ID on insert
CREATE OR REPLACE FUNCTION set_patient_id()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.patient_id IS NULL THEN
        NEW.patient_id := generate_patient_id();
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_set_patient_id
    BEFORE INSERT ON patients
    FOR EACH ROW
    EXECUTE FUNCTION set_patient_id();

-- Update timestamp trigger
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_patients_updated_at
    BEFORE UPDATE ON patients
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_update_patient_services_updated_at
    BEFORE UPDATE ON patient_services
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();

-- ==========================================
-- SAMPLE QUERIES
-- ==========================================
/*
-- Find all patients who have received chiropractic services
SELECT DISTINCT p.*
FROM patients p
JOIN patient_services ps ON p.id = ps.patient_id
WHERE ps.service_name LIKE '%Chiropractic%'
AND ps.status = 'active';

-- Get patient history with all services
SELECT 
    p.first_name || ' ' || p.last_name as patient_name,
    ps.service_name,
    ps.first_service_date,
    ps.last_service_date,
    ps.status
FROM patients p
LEFT JOIN patient_services ps ON p.id = ps.patient_id
WHERE p.email = 'patient@example.com'
ORDER BY ps.first_service_date DESC;

-- Recent uploads for a patient
SELECT 
    file_name,
    file_type,
    upload_date,
    uploaded_by
FROM patient_uploads
WHERE patient_id = (SELECT id FROM patients WHERE email = 'patient@example.com')
ORDER BY upload_date DESC
LIMIT 10;

-- Patient visit history
SELECT 
    visit_date,
    location,
    services_provided,
    primary_provider
FROM patient_visits
WHERE patient_id = (SELECT id FROM patients WHERE email = 'patient@example.com')
ORDER BY visit_date DESC;
*/