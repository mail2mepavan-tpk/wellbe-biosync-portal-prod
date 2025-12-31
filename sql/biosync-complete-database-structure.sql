-- Be Well BioSync Complete Database Structure
-- This file documents the complete separation of BioSync data from other Be Well systems
-- Last Updated: August 7, 2025

-- ==========================================
-- SECTION 1: BIOSYNC FORM SUBMISSIONS
-- ==========================================
-- This table stores the initial BioSync health assessment form submissions
-- It is SEPARATE from the patient check-in system

CREATE TABLE IF NOT EXISTS public.biosync_reports (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Basic patient info from form
    patient_name TEXT,
    patient_email TEXT,
    patient_phone TEXT,
    
    -- Form submission data
    form_data JSONB NOT NULL, -- Complete form submission
    submission_source TEXT DEFAULT 'website',
    
    -- AI Report generation
    report_html TEXT, -- Generated AI report
    report_status TEXT DEFAULT 'pending', -- pending, generated, failed
    report_generated_at TIMESTAMPTZ,
    report_error TEXT,
    
    -- Tracking
    viewed_at TIMESTAMPTZ,
    viewed_by TEXT,
    archived BOOLEAN DEFAULT false,
    
    -- Location/Program info
    location TEXT, -- Birmingham, Berkley, UWM
    program_type TEXT, -- biosync-only, total-transformation
    
    CONSTRAINT biosync_reports_pkey PRIMARY KEY (id)
);

-- Indexes for performance
CREATE INDEX idx_biosync_reports_email ON public.biosync_reports(patient_email);
CREATE INDEX idx_biosync_reports_status ON public.biosync_reports(report_status);
CREATE INDEX idx_biosync_reports_created ON public.biosync_reports(created_at DESC);

-- ==========================================
-- SECTION 2: BIOSYNC PATIENT MANAGEMENT
-- ==========================================
-- This is a COMPLETELY SEPARATE patient database for BioSync
-- NOT connected to the front desk check-in system

CREATE TABLE IF NOT EXISTS public.biosync_patients (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id TEXT UNIQUE NOT NULL, -- Format: BWB-YYYY-XXXXX (e.g., BWB-2025-00001)
    
    -- Required fields
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT NOT NULL,
    
    -- Additional demographics
    date_of_birth DATE,
    gender TEXT,
    address TEXT,
    city TEXT,
    state TEXT,
    zip_code TEXT,
    emergency_contact_name TEXT,
    emergency_contact_phone TEXT,
    
    -- System fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by TEXT,
    status TEXT DEFAULT 'active', -- active, inactive, archived
    
    -- Intake form data
    referred_by TEXT,
    motivation_level INTEGER CHECK (motivation_level >= 1 AND motivation_level <= 10),
    preferred_format TEXT,
    primary_goals TEXT[],
    medical_conditions TEXT[],
    medications TEXT[],
    allergies TEXT[],
    
    -- Consent and privacy
    consent_date TIMESTAMPTZ,
    privacy_accepted BOOLEAN DEFAULT false,
    marketing_consent BOOLEAN DEFAULT false,
    
    CONSTRAINT biosync_patients_pkey PRIMARY KEY (id),
    CONSTRAINT biosync_patients_patient_id_key UNIQUE (patient_id),
    CONSTRAINT biosync_patients_email_key UNIQUE (email)
);

-- ==========================================
-- SECTION 3: BLOOD WORK RESULTS
-- ==========================================
-- Stores lab results for BioSync patients ONLY

CREATE TABLE IF NOT EXISTS public.biosync_blood_work (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id TEXT REFERENCES public.biosync_patients(patient_id) ON DELETE CASCADE,
    test_date DATE NOT NULL,
    lab_name TEXT,
    ordering_provider TEXT,
    
    -- Store results as JSONB for flexibility
    results JSONB NOT NULL,
    /* Example structure:
    {
        "CBC": {
            "WBC": {"value": 6.5, "unit": "K/uL", "range": "4.5-11.0", "flag": "normal"},
            "RBC": {"value": 4.8, "unit": "M/uL", "range": "4.5-5.9", "flag": "normal"}
        },
        "Metabolic": {
            "Glucose": {"value": 95, "unit": "mg/dL", "range": "70-100", "flag": "normal"}
        }
    }
    */
    
    -- File storage
    file_url TEXT,
    file_name TEXT,
    
    -- Analysis and notes
    ai_analysis TEXT,
    provider_notes TEXT,
    
    -- System fields
    uploaded_at TIMESTAMPTZ DEFAULT NOW(),
    uploaded_by TEXT,
    reviewed_at TIMESTAMPTZ,
    reviewed_by TEXT,
    
    CONSTRAINT biosync_blood_work_pkey PRIMARY KEY (id)
);

-- ==========================================
-- SECTION 4: TREATMENT PLANS
-- ==========================================
-- AI-generated and provider-customized treatment plans

CREATE TABLE IF NOT EXISTS public.biosync_treatment_plans (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id TEXT REFERENCES public.biosync_patients(patient_id) ON DELETE CASCADE,
    plan_name TEXT NOT NULL,
    plan_type TEXT, -- 'blood_work_based', 'initial_assessment', 'updated_recommendations'
    start_date DATE,
    end_date DATE,
    
    -- Store plan details as JSONB
    plan_details JSONB NOT NULL,
    /* Structure includes:
    {
        "immediate": ["Service recommendations"],
        "shortTerm": ["3-month goals"],
        "longTerm": ["6-12 month goals"],
        "lifestyle": ["Diet, exercise recommendations"],
        "supplements": ["Vitamin recommendations"],
        "services": {
            "maintain": ["Continue these services"],
            "add": ["Start these services"],
            "modify": ["Adjust these services"],
            "discontinue": ["Stop these services"]
        }
    }
    */
    
    -- For updated recommendations
    previous_plan_id UUID,
    update_reason TEXT,
    key_changes TEXT[],
    
    -- Status tracking
    status TEXT DEFAULT 'draft', -- draft, active, completed, paused
    
    -- System fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    created_by TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    updated_by TEXT,
    
    CONSTRAINT biosync_treatment_plans_pkey PRIMARY KEY (id)
);

-- ==========================================
-- SECTION 5: INTAKE FORMS
-- ==========================================
-- Stores various intake forms beyond initial BioSync

CREATE TABLE IF NOT EXISTS public.biosync_intake_forms (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id TEXT REFERENCES public.biosync_patients(patient_id) ON DELETE CASCADE,
    form_type TEXT NOT NULL, -- 'initial', 'transformation', 'follow_up'
    form_data JSONB NOT NULL,
    
    -- System fields
    submitted_at TIMESTAMPTZ DEFAULT NOW(),
    submitted_by TEXT,
    processed BOOLEAN DEFAULT false,
    processed_at TIMESTAMPTZ,
    
    CONSTRAINT biosync_intake_forms_pkey PRIMARY KEY (id)
);

-- ==========================================
-- SECTION 6: APPOINTMENTS
-- ==========================================
-- BioSync-specific appointments (consultations, follow-ups)

CREATE TABLE IF NOT EXISTS public.biosync_appointments (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id TEXT REFERENCES public.biosync_patients(patient_id) ON DELETE CASCADE,
    appointment_date DATE NOT NULL,
    appointment_time TIME NOT NULL,
    service_type TEXT NOT NULL,
    provider TEXT,
    location TEXT, -- Birmingham, Berkley, UWM
    status TEXT DEFAULT 'scheduled', -- scheduled, confirmed, completed, cancelled, no_show
    notes TEXT,
    
    -- System fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    created_by TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT biosync_appointments_pkey PRIMARY KEY (id)
);

-- ==========================================
-- SECTION 7: DOCUMENTS
-- ==========================================
-- File storage for BioSync patients

CREATE TABLE IF NOT EXISTS public.biosync_documents (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id TEXT REFERENCES public.biosync_patients(patient_id) ON DELETE CASCADE,
    document_type TEXT NOT NULL, -- 'blood_work', 'intake_form', 'consent', 'other'
    document_name TEXT NOT NULL,
    file_url TEXT,
    file_size INTEGER,
    mime_type TEXT,
    
    -- System fields
    uploaded_at TIMESTAMPTZ DEFAULT NOW(),
    uploaded_by TEXT,
    
    CONSTRAINT biosync_documents_pkey PRIMARY KEY (id)
);

-- ==========================================
-- SECTION 8: ACTIVITY LOG
-- ==========================================
-- Audit trail for all BioSync activities

CREATE TABLE IF NOT EXISTS public.biosync_activity_log (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id TEXT REFERENCES public.biosync_patients(patient_id) ON DELETE CASCADE,
    action TEXT NOT NULL, -- 'created', 'updated', 'viewed', 'blood_work_uploaded', etc.
    details JSONB,
    performed_by TEXT,
    performed_at TIMESTAMPTZ DEFAULT NOW(),
    
    CONSTRAINT biosync_activity_log_pkey PRIMARY KEY (id)
);

-- ==========================================
-- INDEXES FOR PERFORMANCE
-- ==========================================
CREATE INDEX idx_biosync_patients_email ON public.biosync_patients(email);
CREATE INDEX idx_biosync_patients_phone ON public.biosync_patients(phone);
CREATE INDEX idx_biosync_patients_patient_id ON public.biosync_patients(patient_id);
CREATE INDEX idx_biosync_patients_status ON public.biosync_patients(status);
CREATE INDEX idx_biosync_blood_work_patient_id ON public.biosync_blood_work(patient_id);
CREATE INDEX idx_biosync_blood_work_test_date ON public.biosync_blood_work(test_date DESC);
CREATE INDEX idx_biosync_appointments_patient_id ON public.biosync_appointments(patient_id);
CREATE INDEX idx_biosync_appointments_date ON public.biosync_appointments(appointment_date);
CREATE INDEX idx_biosync_activity_log_patient_id ON public.biosync_activity_log(patient_id);
CREATE INDEX idx_biosync_activity_log_performed_at ON public.biosync_activity_log(performed_at DESC);

-- ==========================================
-- ROW LEVEL SECURITY (RLS)
-- ==========================================
-- Enable RLS on all tables
ALTER TABLE public.biosync_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biosync_patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biosync_blood_work ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biosync_intake_forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biosync_treatment_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biosync_appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biosync_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biosync_activity_log ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- SECURITY POLICIES
-- ==========================================
-- Staff can view all BioSync data
CREATE POLICY "Staff can view biosync data" ON public.biosync_patients
    FOR SELECT
    TO authenticated
    USING (
        auth.jwt() ->> 'role' IN ('admin', 'provider', 'staff')
    );

-- Similar policies for other tables...

-- ==========================================
-- IMPORTANT NOTES ON SEPARATION
-- ==========================================
/*
1. BIOSYNC IS COMPLETELY SEPARATE FROM:
   - Front desk check-in system (checkins table)
   - Daily accounting reports
   - Staff portal patient management
   - Any other Be Well operational systems

2. BIOSYNC HAS ITS OWN:
   - Patient ID system (BWB-YYYY-XXXXX)
   - Patient database (biosync_patients)
   - Document storage (biosync_documents)
   - Activity tracking (biosync_activity_log)

3. DATA FLOW:
   - BioSync form submission → biosync_reports
   - Staff creates patient record → biosync_patients
   - Blood work uploaded → biosync_blood_work
   - AI generates recommendations → biosync_treatment_plans
   - All activities logged → biosync_activity_log

4. INTEGRATION POINTS:
   - BioSync reports viewable in staff portal
   - Patients can be created from BioSync submissions
   - All data remains in BioSync-specific tables
*/