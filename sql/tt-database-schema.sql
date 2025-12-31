-- Total Transformation Database Schema
-- Extends existing Be Well infrastructure
-- Created: August 10, 2025

-- ============================================
-- EXTEND MASTER PATIENTS TABLE
-- ============================================
-- Add TT-specific columns to existing master_patients table
ALTER TABLE master_patients 
ADD COLUMN IF NOT EXISTS tt_enrollment_status VARCHAR(50) DEFAULT NULL,
ADD COLUMN IF NOT EXISTS tt_current_week INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS tt_program_id VARCHAR(50) DEFAULT NULL,
ADD COLUMN IF NOT EXISTS tt_start_date DATE DEFAULT NULL,
ADD COLUMN IF NOT EXISTS tt_completion_date DATE DEFAULT NULL;

-- Create index for faster TT patient queries
CREATE INDEX IF NOT EXISTS idx_master_patients_tt_status ON master_patients(tt_enrollment_status);

-- ============================================
-- TT INITIAL INTAKES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS tt_intakes (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID REFERENCES master_patients(id) ON DELETE CASCADE,
    
    -- Form data storage
    form_data JSONB NOT NULL,
    
    -- Extracted key fields for quick access
    height_inches INTEGER,
    weight_lbs DECIMAL(5,1),
    body_fat_percentage DECIMAL(4,1),
    primary_goals TEXT[],
    medical_conditions TEXT[],
    current_medications TEXT[],
    
    -- Status tracking
    processing_status VARCHAR(50) DEFAULT 'pending', -- pending, processing, completed, error
    week_1_plan_id UUID,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- TT WEEKLY FOLLOW-UPS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS tt_weekly_followups (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID REFERENCES master_patients(id) ON DELETE CASCADE,
    week_number INTEGER NOT NULL CHECK (week_number BETWEEN 1 AND 12),
    
    -- Form responses
    form_data JSONB NOT NULL,
    
    -- Quick access fields
    adherence_percentage INTEGER CHECK (adherence_percentage BETWEEN 0 AND 100),
    energy_level INTEGER CHECK (energy_level BETWEEN 1 AND 10),
    sleep_quality INTEGER CHECK (sleep_quality BETWEEN 1 AND 10),
    challenges TEXT,
    requested_changes TEXT,
    
    -- Link to generated plan
    next_week_plan_id UUID,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure one follow-up per week per patient
    UNIQUE(patient_id, week_number)
);

-- ============================================
-- TT WEEKLY PLANS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS tt_weekly_plans (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID REFERENCES master_patients(id) ON DELETE CASCADE,
    week_number INTEGER NOT NULL CHECK (week_number BETWEEN 1 AND 12),
    version INTEGER DEFAULT 1,
    
    -- Plan content
    plan_html TEXT NOT NULL,
    plan_json JSONB NOT NULL,
    summary TEXT,
    
    -- AI generation details
    ai_model VARCHAR(100) DEFAULT 'claude-3-haiku-20240307',
    prompt_tokens INTEGER,
    completion_tokens INTEGER,
    generation_time_ms INTEGER,
    
    -- Approval workflow
    approved BOOLEAN DEFAULT FALSE,
    approved_by VARCHAR(255),
    approved_at TIMESTAMP WITH TIME ZONE,
    
    -- Version control
    is_current BOOLEAN DEFAULT TRUE,
    previous_version_id UUID REFERENCES tt_weekly_plans(id),
    version_notes TEXT,
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by VARCHAR(255) DEFAULT 'system',
    
    -- Ensure unique current version per week
    UNIQUE(patient_id, week_number, version)
);

-- ============================================
-- TT PROGRAM METRICS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS tt_program_metrics (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID REFERENCES master_patients(id) ON DELETE CASCADE,
    week_number INTEGER NOT NULL,
    
    -- Biometric measurements
    weight_lbs DECIMAL(5,1),
    body_fat_percentage DECIMAL(4,1),
    muscle_mass_lbs DECIMAL(5,1),
    waist_inches DECIMAL(4,1),
    
    -- Blood markers (if updated)
    blood_glucose_mg_dl INTEGER,
    hba1c DECIMAL(3,1),
    total_cholesterol INTEGER,
    
    -- Performance metrics
    workout_completion_rate DECIMAL(5,2),
    diet_adherence_rate DECIMAL(5,2),
    
    -- Timestamps
    recorded_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    recorded_by VARCHAR(255)
);

-- ============================================
-- TT PRACTITIONER NOTES (extends BioSync pattern)
-- ============================================
CREATE TABLE IF NOT EXISTS tt_practitioner_notes (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID REFERENCES master_patients(id) ON DELETE CASCADE,
    week_number INTEGER,
    
    notes TEXT NOT NULL,
    note_type VARCHAR(50) DEFAULT 'general', -- general, medical, adjustment, concern
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_by VARCHAR(255) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_by VARCHAR(255)
);

-- ============================================
-- TT AUDIT LOG (same pattern as BioSync)
-- ============================================
CREATE TABLE IF NOT EXISTS tt_audit_log (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID REFERENCES master_patients(id),
    action VARCHAR(100) NOT NULL,
    details JSONB,
    performed_by VARCHAR(255) NOT NULL,
    performed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================
CREATE INDEX idx_tt_intakes_patient_id ON tt_intakes(patient_id);
CREATE INDEX idx_tt_intakes_status ON tt_intakes(processing_status);
CREATE INDEX idx_tt_weekly_followups_patient_week ON tt_weekly_followups(patient_id, week_number);
CREATE INDEX idx_tt_weekly_plans_patient_week ON tt_weekly_plans(patient_id, week_number);
CREATE INDEX idx_tt_weekly_plans_current ON tt_weekly_plans(patient_id, is_current);
CREATE INDEX idx_tt_program_metrics_patient_week ON tt_program_metrics(patient_id, week_number);
CREATE INDEX idx_tt_audit_log_patient ON tt_audit_log(patient_id);
CREATE INDEX idx_tt_audit_log_action ON tt_audit_log(action);

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================
-- Enable RLS on all tables
ALTER TABLE tt_intakes ENABLE ROW LEVEL SECURITY;
ALTER TABLE tt_weekly_followups ENABLE ROW LEVEL SECURITY;
ALTER TABLE tt_weekly_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE tt_program_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE tt_practitioner_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE tt_audit_log ENABLE ROW LEVEL SECURITY;

-- Staff can view all TT data
CREATE POLICY "Staff can view all TT intakes" ON tt_intakes
    FOR SELECT TO authenticated
    USING (auth.jwt() ->> 'role' IN ('staff', 'admin', 'management'));

CREATE POLICY "Staff can view all TT followups" ON tt_weekly_followups
    FOR SELECT TO authenticated
    USING (auth.jwt() ->> 'role' IN ('staff', 'admin', 'management'));

CREATE POLICY "Staff can view all TT plans" ON tt_weekly_plans
    FOR SELECT TO authenticated
    USING (auth.jwt() ->> 'role' IN ('staff', 'admin', 'management'));

-- Admin can modify everything
CREATE POLICY "Admin can insert TT data" ON tt_intakes
    FOR INSERT TO authenticated
    WITH CHECK (auth.jwt() ->> 'role' = 'admin');

CREATE POLICY "Admin can update TT data" ON tt_intakes
    FOR UPDATE TO authenticated
    USING (auth.jwt() ->> 'role' = 'admin');

CREATE POLICY "Admin can delete TT data" ON tt_intakes
    FOR DELETE TO authenticated
    USING (auth.jwt() ->> 'role' = 'admin');

-- Apply same policies to other tables
CREATE POLICY "Admin can manage TT followups" ON tt_weekly_followups
    FOR ALL TO authenticated
    USING (auth.jwt() ->> 'role' = 'admin')
    WITH CHECK (auth.jwt() ->> 'role' = 'admin');

CREATE POLICY "Admin can manage TT plans" ON tt_weekly_plans
    FOR ALL TO authenticated
    USING (auth.jwt() ->> 'role' = 'admin')
    WITH CHECK (auth.jwt() ->> 'role' = 'admin');

-- ============================================
-- HELPER FUNCTIONS
-- ============================================

-- Function to get current week for a patient
CREATE OR REPLACE FUNCTION get_patient_tt_week(p_patient_id UUID)
RETURNS INTEGER AS $$
BEGIN
    RETURN COALESCE(
        (SELECT tt_current_week FROM master_patients WHERE id = p_patient_id),
        0
    );
END;
$$ LANGUAGE plpgsql;

-- Function to advance patient to next week
CREATE OR REPLACE FUNCTION advance_tt_week(p_patient_id UUID)
RETURNS INTEGER AS $$
DECLARE
    current_week INTEGER;
    new_week INTEGER;
BEGIN
    SELECT tt_current_week INTO current_week 
    FROM master_patients 
    WHERE id = p_patient_id;
    
    IF current_week IS NULL OR current_week = 0 THEN
        new_week := 1;
    ELSIF current_week < 12 THEN
        new_week := current_week + 1;
    ELSE
        new_week := current_week; -- Cap at 12
    END IF;
    
    UPDATE master_patients 
    SET tt_current_week = new_week,
        updated_at = NOW()
    WHERE id = p_patient_id;
    
    RETURN new_week;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- TRIGGERS
-- ============================================

-- Auto-update timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_tt_intakes_updated_at 
    BEFORE UPDATE ON tt_intakes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Auto-advance week when plan is approved
CREATE OR REPLACE FUNCTION auto_advance_week_on_approval()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.approved = TRUE AND OLD.approved = FALSE AND NEW.is_current = TRUE THEN
        PERFORM advance_tt_week(NEW.patient_id);
        
        -- Log the advancement
        INSERT INTO tt_audit_log (patient_id, action, details, performed_by)
        VALUES (
            NEW.patient_id, 
            'week_advanced',
            jsonb_build_object(
                'from_week', NEW.week_number,
                'to_week', NEW.week_number + 1,
                'plan_id', NEW.id
            ),
            COALESCE(NEW.approved_by, 'system')
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER auto_advance_week_trigger
    AFTER UPDATE ON tt_weekly_plans
    FOR EACH ROW 
    WHEN (NEW.approved = TRUE AND OLD.approved = FALSE)
    EXECUTE FUNCTION auto_advance_week_on_approval();

-- ============================================
-- INITIAL DATA / EXAMPLES
-- ============================================

-- Example: Enroll a patient in TT program
-- UPDATE master_patients 
-- SET tt_enrollment_status = 'active',
--     tt_current_week = 1,
--     tt_program_id = 'TT-2025-001',
--     tt_start_date = CURRENT_DATE
-- WHERE id = 'patient-uuid-here';

COMMENT ON TABLE tt_intakes IS 'Stores Total Transformation initial intake form submissions';
COMMENT ON TABLE tt_weekly_followups IS 'Stores weekly check-in responses from TT patients';
COMMENT ON TABLE tt_weekly_plans IS 'Stores AI-generated weekly transformation plans with versioning';
COMMENT ON TABLE tt_program_metrics IS 'Tracks biometric and performance metrics throughout the program';
COMMENT ON TABLE tt_practitioner_notes IS 'Clinical notes and observations for TT patients';
COMMENT ON TABLE tt_audit_log IS 'Audit trail for all TT-related actions';