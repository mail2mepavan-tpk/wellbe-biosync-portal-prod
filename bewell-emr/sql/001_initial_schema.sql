-- BeWell EMR Initial Schema
-- This will integrate with existing Be Well database later

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Patient Demographics (extends existing patients table)
CREATE TABLE IF NOT EXISTS emr_patients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID, -- Will link to main patients table later
    
    -- Basic Info (some will duplicate main system for now)
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    middle_name VARCHAR(100),
    date_of_birth DATE NOT NULL,
    gender VARCHAR(20),
    
    -- Contact Info
    email VARCHAR(255),
    phone VARCHAR(20),
    address_line1 VARCHAR(255),
    address_line2 VARCHAR(255),
    city VARCHAR(100),
    state VARCHAR(50),
    zip_code VARCHAR(20),
    
    -- Emergency Contact
    emergency_contact_name VARCHAR(255),
    emergency_contact_phone VARCHAR(20),
    emergency_contact_relationship VARCHAR(100),
    
    -- Insurance Info
    insurance_provider VARCHAR(255),
    insurance_policy_number VARCHAR(100),
    insurance_group_number VARCHAR(100),
    
    -- Medical Record Number
    mrn VARCHAR(50) UNIQUE,
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    created_by UUID,
    is_active BOOLEAN DEFAULT true
);

-- Medical History
CREATE TABLE IF NOT EXISTS emr_medical_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID REFERENCES emr_patients(id) ON DELETE CASCADE,
    
    -- Conditions
    chronic_conditions JSONB DEFAULT '[]',
    past_surgeries JSONB DEFAULT '[]',
    
    -- Allergies
    medication_allergies JSONB DEFAULT '[]',
    environmental_allergies JSONB DEFAULT '[]',
    food_allergies JSONB DEFAULT '[]',
    
    -- Family History
    family_history JSONB DEFAULT '[]',
    
    -- Social History
    smoking_status VARCHAR(50),
    alcohol_use VARCHAR(50),
    substance_use TEXT,
    exercise_frequency VARCHAR(50),
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_by UUID
);

-- Medications
CREATE TABLE IF NOT EXISTS emr_medications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID REFERENCES emr_patients(id) ON DELETE CASCADE,
    
    medication_name VARCHAR(255) NOT NULL,
    dosage VARCHAR(100),
    frequency VARCHAR(100),
    route VARCHAR(50),
    prescriber VARCHAR(255),
    
    start_date DATE,
    end_date DATE,
    is_active BOOLEAN DEFAULT true,
    
    notes TEXT,
    
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    created_by UUID
);

-- Vitals
CREATE TABLE IF NOT EXISTS emr_vitals (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID REFERENCES emr_patients(id) ON DELETE CASCADE,
    encounter_id UUID, -- Will link to appointments/encounters
    
    -- Vital Signs
    blood_pressure_systolic INTEGER,
    blood_pressure_diastolic INTEGER,
    heart_rate INTEGER,
    respiratory_rate INTEGER,
    temperature DECIMAL(5,2),
    weight DECIMAL(6,2),
    height DECIMAL(5,2),
    bmi DECIMAL(5,2),
    oxygen_saturation INTEGER,
    
    -- Metadata
    recorded_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    recorded_by UUID
);

-- Clinical Notes (SOAP format)
CREATE TABLE IF NOT EXISTS emr_clinical_notes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID REFERENCES emr_patients(id) ON DELETE CASCADE,
    encounter_id UUID, -- Will link to appointments
    provider_id UUID, -- Will link to staff table
    
    note_type VARCHAR(50) NOT NULL, -- 'SOAP', 'Progress', 'Consultation', etc.
    
    -- SOAP Components
    subjective TEXT,
    objective TEXT,
    assessment TEXT,
    plan TEXT,
    
    -- Alternative format
    content TEXT,
    
    -- Metadata
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    signed_by UUID,
    signed_at TIMESTAMPTZ,
    is_locked BOOLEAN DEFAULT false
);

-- Lab Results
CREATE TABLE IF NOT EXISTS emr_lab_results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID REFERENCES emr_patients(id) ON DELETE CASCADE,
    
    lab_name VARCHAR(255),
    order_date DATE,
    collection_date DATE,
    result_date DATE,
    
    ordering_provider VARCHAR(255),
    
    -- Results stored as JSONB for flexibility
    results JSONB DEFAULT '[]',
    
    -- File attachments
    pdf_url TEXT,
    
    -- Status
    status VARCHAR(50) DEFAULT 'pending', -- pending, partial, complete
    is_abnormal BOOLEAN DEFAULT false,
    
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Problem List
CREATE TABLE IF NOT EXISTS emr_problem_list (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID REFERENCES emr_patients(id) ON DELETE CASCADE,
    
    problem_name VARCHAR(255) NOT NULL,
    icd10_code VARCHAR(20),
    severity VARCHAR(50),
    
    onset_date DATE,
    resolved_date DATE,
    is_active BOOLEAN DEFAULT true,
    
    notes TEXT,
    
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    created_by UUID,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_by UUID
);

-- Document Attachments
CREATE TABLE IF NOT EXISTS emr_documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    patient_id UUID REFERENCES emr_patients(id) ON DELETE CASCADE,
    
    document_type VARCHAR(100) NOT NULL,
    document_name VARCHAR(255) NOT NULL,
    file_url TEXT NOT NULL,
    file_size INTEGER,
    mime_type VARCHAR(100),
    
    description TEXT,
    
    uploaded_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    uploaded_by UUID
);

-- Create indexes
CREATE INDEX idx_emr_patients_mrn ON emr_patients(mrn);
CREATE INDEX idx_emr_patients_name ON emr_patients(last_name, first_name);
CREATE INDEX idx_emr_medications_patient ON emr_medications(patient_id);
CREATE INDEX idx_emr_vitals_patient ON emr_vitals(patient_id);
CREATE INDEX idx_emr_clinical_notes_patient ON emr_clinical_notes(patient_id);
CREATE INDEX idx_emr_lab_results_patient ON emr_lab_results(patient_id);
CREATE INDEX idx_emr_problem_list_patient ON emr_problem_list(patient_id);