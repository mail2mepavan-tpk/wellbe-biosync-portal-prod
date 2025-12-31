-- Be Well BioSync Patient Database Schema
-- This creates a comprehensive patient management system for BioSync data

-- 1. Create patients table (main table)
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
    marketing_consent BOOLEAN DEFAULT false
);

-- 2. Create blood work results table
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
        },
        "Hormones": {
            "Testosterone": {"value": 650, "unit": "ng/dL", "range": "300-1000", "flag": "normal"}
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
    reviewed_by TEXT
);

-- 3. Create intake forms table
CREATE TABLE IF NOT EXISTS public.biosync_intake_forms (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id TEXT REFERENCES public.biosync_patients(patient_id) ON DELETE CASCADE,
    form_type TEXT NOT NULL, -- 'initial', 'transformation', 'follow_up'
    form_data JSONB NOT NULL,
    
    -- System fields
    submitted_at TIMESTAMPTZ DEFAULT NOW(),
    submitted_by TEXT,
    processed BOOLEAN DEFAULT false,
    processed_at TIMESTAMPTZ
);

-- 4. Create treatment plans table
CREATE TABLE IF NOT EXISTS public.biosync_treatment_plans (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id TEXT REFERENCES public.biosync_patients(patient_id) ON DELETE CASCADE,
    plan_name TEXT NOT NULL,
    plan_type TEXT, -- 'weekly', 'monthly', '12_week_transformation'
    start_date DATE,
    end_date DATE,
    
    -- Store plan details as JSONB
    plan_details JSONB NOT NULL,
    /* Example structure:
    {
        "week_1": {
            "monday": {
                "services": ["Chiropractic", "Dry Needling"],
                "supplements": ["Vitamin D", "Omega-3"],
                "nutrition": {"calories": 2200, "protein": 180}
            }
        },
        "recommendations": {
            "iv_therapy": ["NAD+", "Myers Cocktail"],
            "peptides": ["BPC-157", "TB-500"]
        }
    }
    */
    
    -- Status tracking
    status TEXT DEFAULT 'draft', -- draft, active, completed, paused
    
    -- System fields
    created_at TIMESTAMPTZ DEFAULT NOW(),
    created_by TEXT,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    updated_by TEXT
);

-- 5. Create appointments table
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
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Create documents table for file storage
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
    uploaded_by TEXT
);

-- 7. Create activity log for audit trail
CREATE TABLE IF NOT EXISTS public.biosync_activity_log (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id TEXT REFERENCES public.biosync_patients(patient_id) ON DELETE CASCADE,
    action TEXT NOT NULL, -- 'created', 'updated', 'viewed', 'blood_work_uploaded', etc.
    details JSONB,
    performed_by TEXT,
    performed_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_biosync_patients_email ON public.biosync_patients(email);
CREATE INDEX idx_biosync_patients_phone ON public.biosync_patients(phone);
CREATE INDEX idx_biosync_patients_patient_id ON public.biosync_patients(patient_id);
CREATE INDEX idx_biosync_patients_status ON public.biosync_patients(status);
CREATE INDEX idx_biosync_blood_work_patient_id ON public.biosync_blood_work(patient_id);
CREATE INDEX idx_biosync_blood_work_test_date ON public.biosync_blood_work(test_date DESC);
CREATE INDEX idx_biosync_appointments_patient_id ON public.biosync_appointments(patient_id);
CREATE INDEX idx_biosync_appointments_date ON public.biosync_appointments(appointment_date);

-- Create function to generate unique patient IDs
CREATE OR REPLACE FUNCTION generate_patient_id() RETURNS TEXT AS $$
DECLARE
    current_year TEXT;
    last_number INTEGER;
    new_id TEXT;
BEGIN
    current_year := EXTRACT(YEAR FROM NOW())::TEXT;
    
    -- Get the last number used this year
    SELECT COALESCE(MAX(SUBSTRING(patient_id FROM 10 FOR 5)::INTEGER), 0) INTO last_number
    FROM public.biosync_patients
    WHERE patient_id LIKE 'BWB-' || current_year || '-%';
    
    -- Generate new ID
    new_id := 'BWB-' || current_year || '-' || LPAD((last_number + 1)::TEXT, 5, '0');
    
    RETURN new_id;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-generate patient ID
CREATE OR REPLACE FUNCTION set_patient_id() RETURNS TRIGGER AS $$
BEGIN
    IF NEW.patient_id IS NULL THEN
        NEW.patient_id := generate_patient_id();
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_patient_id_trigger
    BEFORE INSERT ON public.biosync_patients
    FOR EACH ROW
    EXECUTE FUNCTION set_patient_id();

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at() RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_biosync_patients_updated_at
    BEFORE UPDATE ON public.biosync_patients
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER update_biosync_treatment_plans_updated_at
    BEFORE UPDATE ON public.biosync_treatment_plans
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at();

-- Enable Row Level Security
ALTER TABLE public.biosync_patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biosync_blood_work ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biosync_intake_forms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biosync_treatment_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biosync_appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biosync_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.biosync_activity_log ENABLE ROW LEVEL SECURITY;

-- Create RLS policies (adjust based on your authentication system)
-- Allow authenticated users with proper roles to view/edit
CREATE POLICY "Staff can view all patients" ON public.biosync_patients
    FOR SELECT
    TO authenticated
    USING (
        auth.jwt() ->> 'role' IN ('admin', 'provider', 'staff')
    );

CREATE POLICY "Staff can insert patients" ON public.biosync_patients
    FOR INSERT
    TO authenticated
    WITH CHECK (
        auth.jwt() ->> 'role' IN ('admin', 'provider', 'staff')
    );

CREATE POLICY "Staff can update patients" ON public.biosync_patients
    FOR UPDATE
    TO authenticated
    USING (
        auth.jwt() ->> 'role' IN ('admin', 'provider', 'staff')
    );

-- Patients can view their own data
CREATE POLICY "Patients can view own data" ON public.biosync_patients
    FOR SELECT
    TO authenticated
    USING (
        email = auth.jwt() ->> 'email'
    );

-- Similar policies for other tables (blood work, appointments, etc.)
CREATE POLICY "Staff can manage blood work" ON public.biosync_blood_work
    FOR ALL
    TO authenticated
    USING (
        auth.jwt() ->> 'role' IN ('admin', 'provider', 'staff')
    );

CREATE POLICY "Patients can view own blood work" ON public.biosync_blood_work
    FOR SELECT
    TO authenticated
    USING (
        patient_id IN (
            SELECT patient_id FROM public.biosync_patients
            WHERE email = auth.jwt() ->> 'email'
        )
    );

-- Grant permissions
GRANT ALL ON public.biosync_patients TO authenticated;
GRANT ALL ON public.biosync_blood_work TO authenticated;
GRANT ALL ON public.biosync_intake_forms TO authenticated;
GRANT ALL ON public.biosync_treatment_plans TO authenticated;
GRANT ALL ON public.biosync_appointments TO authenticated;
GRANT ALL ON public.biosync_documents TO authenticated;
GRANT ALL ON public.biosync_activity_log TO authenticated;

-- Grant sequence permissions
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Add comments for documentation
COMMENT ON TABLE public.biosync_patients IS 'Main patient registry for Be Well BioSync system';
COMMENT ON TABLE public.biosync_blood_work IS 'Patient blood work results and analysis';
COMMENT ON TABLE public.biosync_intake_forms IS 'Patient intake form submissions';
COMMENT ON TABLE public.biosync_treatment_plans IS 'Personalized treatment and wellness plans';
COMMENT ON TABLE public.biosync_appointments IS 'Patient appointment scheduling';
COMMENT ON TABLE public.biosync_documents IS 'Document storage for patient files';
COMMENT ON TABLE public.biosync_activity_log IS 'Audit trail of all patient-related activities';

-- Sample data to test (remove in production)
-- INSERT INTO public.biosync_patients (first_name, last_name, email, phone) 
-- VALUES ('Test', 'Patient', 'test@example.com', '555-0123');