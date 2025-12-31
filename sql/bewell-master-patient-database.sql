-- ==========================================
-- BE WELL MASTER PATIENT DATABASE
-- ==========================================
-- This is the MASTER patient/client database for ALL Be Well operations
-- COMPLETELY SEPARATE from all other systems (accounting, check-in, BioSync, etc.)
-- For current patients, prospective patients, and client management ONLY
-- Last Updated: August 7, 2025

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==========================================
-- MASTER PATIENTS TABLE
-- ==========================================
-- This is THE central patient record for Be Well
-- All other systems should reference this patient ID
CREATE TABLE IF NOT EXISTS public.master_patients (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id TEXT UNIQUE NOT NULL, -- Format: BW-YYYY-XXXXX (e.g., BW-2025-00001)
    
    -- CORE REQUIRED FIELDS
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT NOT NULL,
    
    -- ADDRESS
    address TEXT,
    city TEXT,
    state TEXT,
    zip_code TEXT,
    
    -- PATIENT TYPE
    patient_type TEXT DEFAULT 'prospective', -- 'prospective', 'active', 'inactive', 'former'
    
    -- FIRST VISIT
    first_visit_date DATE,
    first_visit_location TEXT, -- Birmingham, Berkley, UWM
    first_visit_service TEXT,
    
    -- KEY DATES
    date_added TIMESTAMPTZ DEFAULT NOW(),
    last_contact_date DATE,
    last_visit_date DATE,
    
    -- STATUS
    status TEXT DEFAULT 'active', -- 'active', 'inactive', 'archived', 'deceased'
    status_reason TEXT,
    status_changed_date DATE,
    
    -- MARKETING
    referral_source TEXT,
    marketing_consent BOOLEAN DEFAULT false,
    email_opt_in BOOLEAN DEFAULT true,
    sms_opt_in BOOLEAN DEFAULT true,
    
    -- SYSTEM FIELDS
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by TEXT,
    updated_by TEXT
);

-- Create comprehensive indexes
CREATE UNIQUE INDEX IF NOT EXISTS idx_master_patients_email ON public.master_patients(LOWER(email));
CREATE INDEX IF NOT EXISTS idx_master_patients_phone ON public.master_patients(phone);
CREATE INDEX IF NOT EXISTS idx_master_patients_name ON public.master_patients(LOWER(last_name), LOWER(first_name));
CREATE INDEX IF NOT EXISTS idx_master_patients_patient_id ON public.master_patients(patient_id);
CREATE INDEX IF NOT EXISTS idx_master_patients_type ON public.master_patients(patient_type);
CREATE INDEX IF NOT EXISTS idx_master_patients_status ON public.master_patients(status);
CREATE INDEX IF NOT EXISTS idx_master_patients_first_visit ON public.master_patients(first_visit_date);

-- ==========================================
-- PATIENT NOTES
-- ==========================================
-- All notes about patients in one place
CREATE TABLE IF NOT EXISTS public.master_patient_notes (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id UUID REFERENCES public.master_patients(id) ON DELETE CASCADE,
    
    -- NOTE DETAILS
    note_date DATE DEFAULT CURRENT_DATE,
    note_time TIME DEFAULT CURRENT_TIME,
    note_type TEXT NOT NULL, -- 'general', 'clinical', 'financial', 'scheduling', 'follow_up'
    note_category TEXT, -- 'complaint', 'progress', 'plan', 'internal', 'communication'
    note_text TEXT NOT NULL,
    
    -- IMPORTANCE
    priority TEXT DEFAULT 'normal', -- 'low', 'normal', 'high', 'urgent'
    is_alert BOOLEAN DEFAULT false, -- Shows as alert when viewing patient
    alert_until DATE, -- Alert expires on this date
    
    -- PRIVACY
    is_private BOOLEAN DEFAULT false, -- Only certain roles can see
    visible_to_roles TEXT[], -- Which roles can see if private
    
    -- FOLLOW UP
    requires_action BOOLEAN DEFAULT false,
    action_type TEXT, -- 'call', 'email', 'schedule', 'review'
    action_due_date DATE,
    action_assigned_to TEXT,
    action_completed BOOLEAN DEFAULT false,
    action_completed_date DATE,
    action_completed_by TEXT,
    
    -- SYSTEM
    created_by TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    modified_by TEXT,
    modified_at TIMESTAMPTZ
);

-- Indexes for notes
CREATE INDEX IF NOT EXISTS idx_master_patient_notes_patient ON public.master_patient_notes(patient_id);
CREATE INDEX IF NOT EXISTS idx_master_patient_notes_date ON public.master_patient_notes(note_date DESC);
CREATE INDEX IF NOT EXISTS idx_master_patient_notes_type ON public.master_patient_notes(note_type);
CREATE INDEX IF NOT EXISTS idx_master_patient_notes_priority ON public.master_patient_notes(priority);
CREATE INDEX IF NOT EXISTS idx_master_patient_notes_action ON public.master_patient_notes(requires_action, action_completed);

-- ==========================================
-- PATIENT SERVICES
-- ==========================================
-- Which services each patient uses or is interested in
CREATE TABLE IF NOT EXISTS public.master_patient_services (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id UUID REFERENCES public.master_patients(id) ON DELETE CASCADE,
    
    -- SERVICE INFO
    service_name TEXT NOT NULL,
    service_category TEXT NOT NULL, -- 'chiropractic', 'wellness', 'iv_therapy', 'diagnostic', 'aesthetic'
    
    -- STATUS
    status TEXT DEFAULT 'interested', -- 'interested', 'scheduled', 'active', 'paused', 'completed', 'declined'
    status_date DATE DEFAULT CURRENT_DATE,
    
    -- DATES
    first_inquiry_date DATE DEFAULT CURRENT_DATE,
    first_service_date DATE,
    last_service_date DATE,
    next_scheduled_date DATE,
    
    -- FREQUENCY
    frequency TEXT, -- 'once', 'weekly', 'biweekly', 'monthly', 'as_needed'
    total_sessions INTEGER DEFAULT 0,
    
    -- PROVIDER
    preferred_provider TEXT,
    preferred_location TEXT,
    
    -- NOTES
    service_notes TEXT,
    
    -- SYSTEM
    added_date TIMESTAMPTZ DEFAULT NOW(),
    added_by TEXT,
    updated_date TIMESTAMPTZ,
    updated_by TEXT
);

-- Indexes for services
CREATE INDEX IF NOT EXISTS idx_master_patient_services_patient ON public.master_patient_services(patient_id);
CREATE INDEX IF NOT EXISTS idx_master_patient_services_service ON public.master_patient_services(service_name);
CREATE INDEX IF NOT EXISTS idx_master_patient_services_category ON public.master_patient_services(service_category);
CREATE INDEX IF NOT EXISTS idx_master_patient_services_status ON public.master_patient_services(status);

-- ==========================================
-- PATIENT UPLOADS
-- ==========================================
-- All documents uploaded for patients
CREATE TABLE IF NOT EXISTS public.master_patient_uploads (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id UUID REFERENCES public.master_patients(id) ON DELETE CASCADE,
    
    -- FILE INFO
    file_name TEXT NOT NULL,
    file_type TEXT NOT NULL, -- 'lab_results', 'imaging', 'insurance', 'consent', 'intake', 'id', 'other'
    file_category TEXT, -- More specific category
    file_url TEXT NOT NULL,
    file_size INTEGER,
    mime_type TEXT,
    
    -- METADATA
    document_date DATE, -- Date of the document (not upload date)
    description TEXT,
    
    -- FOR LAB RESULTS
    is_lab_result BOOLEAN DEFAULT false,
    lab_provider TEXT,
    lab_ordered_by TEXT,
    results_summary TEXT,
    abnormal_findings TEXT,
    
    -- VISIBILITY
    is_patient_visible BOOLEAN DEFAULT true, -- Can patient see in portal
    is_provider_only BOOLEAN DEFAULT false, -- Only providers can see
    
    -- SYSTEM
    uploaded_date DATE DEFAULT CURRENT_DATE,
    uploaded_by TEXT NOT NULL,
    uploaded_at TIMESTAMPTZ DEFAULT NOW(),
    reviewed_by TEXT,
    reviewed_date DATE
);

-- Indexes for uploads
CREATE INDEX IF NOT EXISTS idx_master_patient_uploads_patient ON public.master_patient_uploads(patient_id);
CREATE INDEX IF NOT EXISTS idx_master_patient_uploads_type ON public.master_patient_uploads(file_type);
CREATE INDEX IF NOT EXISTS idx_master_patient_uploads_date ON public.master_patient_uploads(document_date DESC);
CREATE INDEX IF NOT EXISTS idx_master_patient_uploads_lab ON public.master_patient_uploads(is_lab_result);

-- ==========================================
-- COMPREHENSIVE SERVICES LIST
-- ==========================================
-- Master list of ALL Be Well services
CREATE TABLE IF NOT EXISTS public.master_services (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    service_code TEXT UNIQUE NOT NULL, -- Internal code
    service_name TEXT UNIQUE NOT NULL,
    service_category TEXT NOT NULL,
    subcategory TEXT,
    description TEXT,
    
    -- SERVICE DETAILS
    typical_duration INTEGER, -- minutes
    requires_provider BOOLEAN DEFAULT true,
    requires_equipment TEXT[],
    
    -- AVAILABILITY
    is_active BOOLEAN DEFAULT true,
    locations TEXT[], -- Which locations offer this
    
    -- REQUIREMENTS
    requires_consultation BOOLEAN DEFAULT false,
    requires_labs BOOLEAN DEFAULT false,
    age_restrictions TEXT,
    contraindications TEXT[],
    
    -- SYSTEM
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert ALL Be Well services
INSERT INTO public.master_services (service_code, service_name, service_category, subcategory) VALUES
    -- CHIROPRACTIC
    ('CHIRO-ADJ', 'Chiropractic Adjustment', 'chiropractic', 'treatment'),
    ('CHIRO-EXAM', 'Chiropractic Examination', 'chiropractic', 'diagnostic'),
    ('CHIRO-XRAY', 'Chiropractic X-Ray', 'chiropractic', 'diagnostic'),
    ('CHIRO-REHAB', 'Chiropractic Rehab', 'chiropractic', 'therapy'),
    
    -- MASSAGE & BODYWORK
    ('MASS-THER', 'Therapeutic Massage', 'bodywork', 'massage'),
    ('MASS-DEEP', 'Deep Tissue Massage', 'bodywork', 'massage'),
    ('MASS-SPORT', 'Sports Massage', 'bodywork', 'massage'),
    ('MASS-PRENATAL', 'Prenatal Massage', 'bodywork', 'massage'),
    ('CUP-THER', 'Cupping Therapy', 'bodywork', 'alternative'),
    ('NEEDLE-DRY', 'Dry Needling', 'bodywork', 'alternative'),
    
    -- IV THERAPY
    ('IV-MYERS', 'Myers Cocktail IV', 'iv_therapy', 'vitamin'),
    ('IV-IMMUNE', 'Immune Boost IV', 'iv_therapy', 'vitamin'),
    ('IV-ENERGY', 'Energy Boost IV', 'iv_therapy', 'vitamin'),
    ('IV-HYDRATE', 'Hydration IV', 'iv_therapy', 'hydration'),
    ('IV-NAD', 'NAD+ IV Therapy', 'iv_therapy', 'anti-aging'),
    ('IV-GLUT', 'Glutathione IV', 'iv_therapy', 'detox'),
    
    -- INJECTIONS
    ('INJ-B12', 'B12 Injection', 'injection', 'vitamin'),
    ('INJ-LIPO', 'Lipotropic Injection', 'injection', 'weight_loss'),
    ('INJ-VIT-D', 'Vitamin D Injection', 'injection', 'vitamin'),
    ('INJ-BIOTIN', 'Biotin Injection', 'injection', 'beauty'),
    
    -- PEPTIDE THERAPY
    ('PEP-SEMA', 'Semaglutide', 'peptide', 'weight_loss'),
    ('PEP-TIRZ', 'Tirzepatide', 'peptide', 'weight_loss'),
    ('PEP-IPA', 'Ipamorelin', 'peptide', 'growth_hormone'),
    ('PEP-CJC', 'CJC-1295', 'peptide', 'growth_hormone'),
    ('PEP-BPC', 'BPC-157', 'peptide', 'healing'),
    
    -- DIAGNOSTICS
    ('LAB-COMP', 'Comprehensive Blood Panel', 'diagnostic', 'blood'),
    ('LAB-HORM', 'Hormone Panel', 'diagnostic', 'blood'),
    ('LAB-THYROID', 'Thyroid Panel', 'diagnostic', 'blood'),
    ('LAB-FOOD', 'Food Sensitivity Test', 'diagnostic', 'allergy'),
    ('LAB-MICRO', 'Micronutrient Test', 'diagnostic', 'nutrition'),
    ('LAB-GENE', 'Genetic Testing', 'diagnostic', 'genetic'),
    
    -- WELLNESS SERVICES
    ('COLON-HYDRO', 'Colon Hydrotherapy', 'wellness', 'detox'),
    ('RED-LIGHT', 'Red Light Therapy', 'wellness', 'therapy'),
    ('COMPRESS', 'Compression Therapy', 'wellness', 'recovery'),
    ('CRYO-SPOT', 'Spot Cryotherapy', 'wellness', 'recovery'),
    ('ESTIM', 'Electric Stimulation', 'wellness', 'therapy'),
    
    -- PROGRAMS
    ('PROG-BIOSYNC', 'BioSync Consultation', 'program', 'assessment'),
    ('PROG-TRANSFORM', 'Total Transformation Program', 'program', 'comprehensive'),
    ('PROG-WEIGHT', 'Medical Weight Loss Program', 'program', 'weight_loss'),
    ('PROG-HORMONE', 'Hormone Optimization Program', 'program', 'hormone'),
    ('PROG-DETOX', 'Detox Program', 'program', 'detox'),
    
    -- AESTHETIC
    ('SKIN-CONSULT', 'Skin Consultation', 'aesthetic', 'consultation'),
    ('SKIN-FACIAL', 'Medical Facial', 'aesthetic', 'treatment'),
    
    -- OTHER
    ('CONSULT-NUTRITION', 'Nutrition Consultation', 'consultation', 'wellness'),
    ('CONSULT-SUPP', 'Supplement Consultation', 'consultation', 'wellness'),
    ('CORP-WELLNESS', 'Corporate Wellness', 'program', 'corporate')
ON CONFLICT (service_code) DO NOTHING;

-- ==========================================
-- PATIENT COMMUNICATION LOG
-- ==========================================
-- Track all communications with patients
CREATE TABLE IF NOT EXISTS public.master_patient_communications (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id UUID REFERENCES public.master_patients(id) ON DELETE CASCADE,
    
    -- COMMUNICATION DETAILS
    comm_date DATE DEFAULT CURRENT_DATE,
    comm_time TIME DEFAULT CURRENT_TIME,
    comm_type TEXT NOT NULL, -- 'phone_out', 'phone_in', 'email_out', 'email_in', 'text_out', 'text_in', 'mail', 'in_person'
    comm_direction TEXT NOT NULL, -- 'outbound', 'inbound'
    comm_method TEXT NOT NULL, -- 'phone', 'email', 'text', 'mail', 'in_person'
    
    -- PURPOSE
    comm_reason TEXT NOT NULL, -- 'appointment', 'follow_up', 'billing', 'clinical', 'marketing', 'general'
    comm_subject TEXT,
    
    -- CONTENT
    comm_notes TEXT NOT NULL,
    
    -- OUTCOME
    outcome TEXT, -- 'connected', 'voicemail', 'no_answer', 'email_sent', 'response_received'
    requires_followup BOOLEAN DEFAULT false,
    followup_date DATE,
    followup_notes TEXT,
    
    -- SYSTEM
    staff_name TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for communications
CREATE INDEX IF NOT EXISTS idx_master_patient_comm_patient ON public.master_patient_communications(patient_id);
CREATE INDEX IF NOT EXISTS idx_master_patient_comm_date ON public.master_patient_communications(comm_date DESC);
CREATE INDEX IF NOT EXISTS idx_master_patient_comm_type ON public.master_patient_communications(comm_type);
CREATE INDEX IF NOT EXISTS idx_master_patient_comm_reason ON public.master_patient_communications(comm_reason);

-- ==========================================
-- PATIENT TAGS
-- ==========================================
-- Flexible tagging system for patients
CREATE TABLE IF NOT EXISTS public.master_patient_tags (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id UUID REFERENCES public.master_patients(id) ON DELETE CASCADE,
    tag_name TEXT NOT NULL,
    tag_category TEXT, -- 'clinical', 'marketing', 'administrative', 'custom'
    added_date DATE DEFAULT CURRENT_DATE,
    added_by TEXT,
    
    UNIQUE(patient_id, tag_name)
);

-- Indexes for tags
CREATE INDEX IF NOT EXISTS idx_master_patient_tags_patient ON public.master_patient_tags(patient_id);
CREATE INDEX IF NOT EXISTS idx_master_patient_tags_name ON public.master_patient_tags(tag_name);

-- ==========================================
-- ROW LEVEL SECURITY
-- ==========================================
ALTER TABLE public.master_patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.master_patient_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.master_patient_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.master_patient_uploads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.master_patient_communications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.master_patient_tags ENABLE ROW LEVEL SECURITY;

-- Basic policies for authenticated users
CREATE POLICY "Staff can manage master patients" ON public.master_patients
    FOR ALL TO authenticated USING (true);

CREATE POLICY "Staff can manage patient notes" ON public.master_patient_notes
    FOR ALL TO authenticated USING (true);

CREATE POLICY "Staff can manage patient services" ON public.master_patient_services
    FOR ALL TO authenticated USING (true);

CREATE POLICY "Staff can manage patient uploads" ON public.master_patient_uploads
    FOR ALL TO authenticated USING (true);

CREATE POLICY "Staff can manage patient communications" ON public.master_patient_communications
    FOR ALL TO authenticated USING (true);

CREATE POLICY "Staff can manage patient tags" ON public.master_patient_tags
    FOR ALL TO authenticated USING (true);

-- Anon policies for Netlify functions
CREATE POLICY "Anon can access master patients" ON public.master_patients
    FOR ALL TO anon USING (true);

CREATE POLICY "Anon can access patient notes" ON public.master_patient_notes
    FOR ALL TO anon USING (true);

CREATE POLICY "Anon can access patient services" ON public.master_patient_services
    FOR ALL TO anon USING (true);

CREATE POLICY "Anon can access patient uploads" ON public.master_patient_uploads
    FOR ALL TO anon USING (true);

CREATE POLICY "Anon can access patient communications" ON public.master_patient_communications
    FOR ALL TO anon USING (true);

CREATE POLICY "Anon can access patient tags" ON public.master_patient_tags
    FOR ALL TO anon USING (true);

-- ==========================================
-- HELPER FUNCTIONS
-- ==========================================
-- Generate next patient ID
CREATE OR REPLACE FUNCTION generate_master_patient_id()
RETURNS TEXT AS $$
DECLARE
    current_year TEXT;
    last_number INTEGER;
    new_number TEXT;
BEGIN
    current_year := TO_CHAR(CURRENT_DATE, 'YYYY');
    
    SELECT COALESCE(MAX(CAST(SUBSTRING(patient_id FROM 9 FOR 5) AS INTEGER)), 0)
    INTO last_number
    FROM master_patients
    WHERE patient_id LIKE 'BW-' || current_year || '-%';
    
    new_number := LPAD((last_number + 1)::TEXT, 5, '0');
    
    RETURN 'BW-' || current_year || '-' || new_number;
END;
$$ LANGUAGE plpgsql;

-- ==========================================
-- TRIGGERS
-- ==========================================
-- Auto-generate patient ID
CREATE OR REPLACE FUNCTION set_master_patient_id()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.patient_id IS NULL THEN
        NEW.patient_id := generate_master_patient_id();
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_set_master_patient_id
    BEFORE INSERT ON master_patients
    FOR EACH ROW
    EXECUTE FUNCTION set_master_patient_id();

-- Update timestamp
CREATE OR REPLACE FUNCTION update_master_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    NEW.updated_by = current_setting('app.current_user', true);
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_master_patients
    BEFORE UPDATE ON master_patients
    FOR EACH ROW
    EXECUTE FUNCTION update_master_updated_at();

-- ==========================================
-- VIEWS FOR COMMON QUERIES
-- ==========================================
-- Active patients with service summary
CREATE OR REPLACE VIEW active_patients_summary AS
SELECT 
    p.patient_id,
    p.first_name,
    p.last_name,
    p.email,
    p.phone,
    p.patient_type,
    p.first_visit_date,
    COUNT(DISTINCT ps.service_category) as service_categories,
    COUNT(DISTINCT ps.service_name) as total_services,
    MAX(ps.last_service_date) as last_service_date
FROM master_patients p
LEFT JOIN master_patient_services ps ON p.id = ps.patient_id
WHERE p.status = 'active'
GROUP BY p.id, p.patient_id, p.first_name, p.last_name, p.email, p.phone, p.patient_type, p.first_visit_date;

-- Patients needing follow-up
CREATE OR REPLACE VIEW patients_needing_followup AS
SELECT DISTINCT
    p.patient_id,
    p.first_name || ' ' || p.last_name as patient_name,
    p.phone,
    p.email,
    'Note Follow-up' as followup_type,
    n.action_due_date as due_date,
    n.action_type,
    n.note_text
FROM master_patients p
JOIN master_patient_notes n ON p.id = n.patient_id
WHERE n.requires_action = true 
AND n.action_completed = false
AND n.action_due_date <= CURRENT_DATE + INTERVAL '7 days'
UNION ALL
SELECT DISTINCT
    p.patient_id,
    p.first_name || ' ' || p.last_name as patient_name,
    p.phone,
    p.email,
    'Communication Follow-up' as followup_type,
    c.followup_date as due_date,
    'Communication' as action_type,
    c.followup_notes
FROM master_patients p
JOIN master_patient_communications c ON p.id = c.patient_id
WHERE c.requires_followup = true
AND c.followup_date <= CURRENT_DATE + INTERVAL '7 days';

-- ==========================================
-- INITIAL DATA / TESTING
-- ==========================================
/*
-- Example: Add a test patient
INSERT INTO master_patients (first_name, last_name, phone, email, patient_type)
VALUES ('Test', 'Patient', '555-0123', 'test@example.com', 'prospective');

-- Example: Add a service interest
INSERT INTO master_patient_services (patient_id, service_name, service_category, status)
SELECT id, 'Chiropractic Adjustment', 'chiropractic', 'interested'
FROM master_patients WHERE email = 'test@example.com';

-- Example: Add a note
INSERT INTO master_patient_notes (patient_id, note_type, note_text, created_by)
SELECT id, 'general', 'Patient called to inquire about services', 'Staff'
FROM master_patients WHERE email = 'test@example.com';
*/