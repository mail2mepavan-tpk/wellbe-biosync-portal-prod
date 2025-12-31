-- Total Transformation Versioning System
-- Implements same versioning as BioSync for TT Reports

-- 1. Add versioning columns to tt_intakes table
ALTER TABLE tt_intakes ADD COLUMN IF NOT EXISTS version_number INTEGER DEFAULT 1;
ALTER TABLE tt_intakes ADD COLUMN IF NOT EXISTS is_current_version BOOLEAN DEFAULT true;
ALTER TABLE tt_intakes ADD COLUMN IF NOT EXISTS parent_intake_id UUID REFERENCES tt_intakes(id);
ALTER TABLE tt_intakes ADD COLUMN IF NOT EXISTS version_notes TEXT;
ALTER TABLE tt_intakes ADD COLUMN IF NOT EXISTS created_by TEXT;
ALTER TABLE tt_intakes ADD COLUMN IF NOT EXISTS version_created_at TIMESTAMPTZ DEFAULT now();

-- 2. Create tt_documents table for file uploads
CREATE TABLE IF NOT EXISTS tt_documents (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID NOT NULL REFERENCES master_patients(id),
    intake_id UUID REFERENCES tt_intakes(id),
    plan_id UUID REFERENCES tt_weekly_plans(id),
    file_name TEXT NOT NULL,
    file_type TEXT NOT NULL,
    file_size BIGINT,
    file_url TEXT,
    upload_type TEXT NOT NULL CHECK (upload_type IN ('blood_work', 'medical_record', 'supplement_list', 'progress_photo', 'other')),
    description TEXT,
    uploaded_by TEXT NOT NULL,
    uploaded_at TIMESTAMPTZ DEFAULT now(),
    is_active BOOLEAN DEFAULT true,
    metadata JSONB DEFAULT '{}'::jsonb
);

-- 3. Create tt_intake_versions view
CREATE OR REPLACE VIEW tt_intake_versions AS
SELECT 
    i.*,
    p.first_name,
    p.last_name,
    p.email,
    p.phone,
    COUNT(v.id) OVER (PARTITION BY COALESCE(i.parent_intake_id, i.id)) as total_versions
FROM tt_intakes i
JOIN master_patients p ON i.patient_id = p.id
LEFT JOIN tt_intakes v ON v.parent_intake_id = COALESCE(i.parent_intake_id, i.id)
ORDER BY p.last_name, p.first_name, i.version_number DESC;

-- 4. Function to create a new version of an intake
CREATE OR REPLACE FUNCTION create_tt_intake_version(
    p_intake_id UUID,
    p_version_notes TEXT,
    p_created_by TEXT,
    p_form_data JSONB DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
    v_new_id UUID;
    v_parent_id UUID;
    v_next_version INTEGER;
    v_current_data RECORD;
BEGIN
    -- Get current intake data
    SELECT * INTO v_current_data FROM tt_intakes WHERE id = p_intake_id;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Intake not found: %', p_intake_id;
    END IF;
    
    -- Determine parent ID (original intake)
    v_parent_id := COALESCE(v_current_data.parent_intake_id, p_intake_id);
    
    -- Get next version number
    SELECT COALESCE(MAX(version_number), 0) + 1 INTO v_next_version
    FROM tt_intakes 
    WHERE parent_intake_id = v_parent_id OR id = v_parent_id;
    
    -- Mark all existing versions as not current
    UPDATE tt_intakes 
    SET is_current_version = false 
    WHERE (parent_intake_id = v_parent_id OR id = v_parent_id) 
    AND is_current_version = true;
    
    -- Create new version
    INSERT INTO tt_intakes (
        patient_id,
        form_data,
        processing_status,
        height_inches,
        weight_lbs,
        body_fat_percentage,
        primary_goals,
        medical_conditions,
        current_medications,
        week_1_plan_id,
        parent_intake_id,
        version_number,
        is_current_version,
        version_notes,
        created_by,
        version_created_at
    ) VALUES (
        v_current_data.patient_id,
        COALESCE(p_form_data, v_current_data.form_data),
        v_current_data.processing_status,
        COALESCE((p_form_data->>'height_inches')::INTEGER, v_current_data.height_inches),
        COALESCE((p_form_data->>'weight_lbs')::NUMERIC, v_current_data.weight_lbs),
        COALESCE((p_form_data->>'body_fat_percentage')::NUMERIC, v_current_data.body_fat_percentage),
        COALESCE(
            CASE 
                WHEN p_form_data ? 'primary_goals' THEN 
                    ARRAY(SELECT jsonb_array_elements_text(p_form_data->'primary_goals'))
                ELSE NULL
            END,
            v_current_data.primary_goals
        ),
        COALESCE(
            CASE 
                WHEN p_form_data ? 'medical_conditions' THEN 
                    ARRAY(SELECT jsonb_array_elements_text(p_form_data->'medical_conditions'))
                ELSE NULL
            END,
            v_current_data.medical_conditions
        ),
        COALESCE(
            CASE 
                WHEN p_form_data ? 'current_medications' THEN 
                    ARRAY(SELECT jsonb_array_elements_text(p_form_data->'current_medications'))
                ELSE NULL
            END,
            v_current_data.current_medications
        ),
        v_current_data.week_1_plan_id,
        v_parent_id,
        v_next_version,
        true,
        p_version_notes,
        p_created_by,
        now()
    ) RETURNING id INTO v_new_id;
    
    RETURN v_new_id;
END;
$$ LANGUAGE plpgsql;

-- 5. Add practitioner notes to tt_weekly_plans if not exists
ALTER TABLE tt_weekly_plans ADD COLUMN IF NOT EXISTS practitioner_notes TEXT;
ALTER TABLE tt_weekly_plans ADD COLUMN IF NOT EXISTS notes_updated_by TEXT;
ALTER TABLE tt_weekly_plans ADD COLUMN IF NOT EXISTS notes_updated_at TIMESTAMPTZ;

-- 6. Create tt_notes_audit table
CREATE TABLE IF NOT EXISTS tt_notes_audit (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    plan_id UUID NOT NULL REFERENCES tt_weekly_plans(id),
    notes_before TEXT,
    notes_after TEXT,
    changed_by TEXT NOT NULL,
    changed_at TIMESTAMPTZ DEFAULT now(),
    change_type TEXT NOT NULL CHECK (change_type IN ('create', 'update', 'delete'))
);

-- 7. Add indexes
CREATE INDEX IF NOT EXISTS idx_tt_intakes_parent ON tt_intakes(parent_intake_id);
CREATE INDEX IF NOT EXISTS idx_tt_intakes_version ON tt_intakes(version_number);
CREATE INDEX IF NOT EXISTS idx_tt_intakes_current ON tt_intakes(is_current_version);
CREATE INDEX IF NOT EXISTS idx_tt_documents_patient ON tt_documents(patient_id);
CREATE INDEX IF NOT EXISTS idx_tt_documents_intake ON tt_documents(intake_id);
CREATE INDEX IF NOT EXISTS idx_tt_documents_plan ON tt_documents(plan_id);
CREATE INDEX IF NOT EXISTS idx_tt_notes_audit_plan ON tt_notes_audit(plan_id);

-- 8. Row Level Security policies
ALTER TABLE tt_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE tt_notes_audit ENABLE ROW LEVEL SECURITY;

-- Documents policies
CREATE POLICY "Staff can view all documents" ON tt_documents
    FOR SELECT USING (true);

CREATE POLICY "Staff can insert documents" ON tt_documents
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Admin can update documents" ON tt_documents
    FOR UPDATE USING (true);

CREATE POLICY "Admin can delete documents" ON tt_documents
    FOR DELETE USING (true);

-- Notes audit policies
CREATE POLICY "Staff can view all audit logs" ON tt_notes_audit
    FOR SELECT USING (true);

CREATE POLICY "System can insert audit logs" ON tt_notes_audit
    FOR INSERT WITH CHECK (true);

-- 9. Trigger to auto-create audit log for notes changes
CREATE OR REPLACE FUNCTION tt_notes_audit_trigger() RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'UPDATE' AND OLD.practitioner_notes IS DISTINCT FROM NEW.practitioner_notes THEN
        INSERT INTO tt_notes_audit (
            plan_id,
            notes_before,
            notes_after,
            changed_by,
            change_type
        ) VALUES (
            NEW.id,
            OLD.practitioner_notes,
            NEW.practitioner_notes,
            NEW.notes_updated_by,
            'update'
        );
    ELSIF TG_OP = 'INSERT' AND NEW.practitioner_notes IS NOT NULL THEN
        INSERT INTO tt_notes_audit (
            plan_id,
            notes_before,
            notes_after,
            changed_by,
            change_type
        ) VALUES (
            NEW.id,
            NULL,
            NEW.practitioner_notes,
            NEW.notes_updated_by,
            'create'
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tt_weekly_plans_notes_audit
    AFTER INSERT OR UPDATE ON tt_weekly_plans
    FOR EACH ROW
    EXECUTE FUNCTION tt_notes_audit_trigger();