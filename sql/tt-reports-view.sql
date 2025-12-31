-- Create TT Reports View
-- This view combines data from multiple tables for the staff dashboard

CREATE OR REPLACE VIEW tt_reports AS
SELECT 
    p.id,
    p.id as patient_id,
    p.patient_id as master_patient_id,
    p.patient_id as form_submission_id,  -- For compatibility
    p.patient_id as submission_id,        -- For compatibility
    mp.first_name || ' ' || mp.last_name as patient_name,
    mp.email as patient_email,
    mp.phone as patient_phone,
    mp.tt_program_id,
    p.week_number,
    p.plan_html as report_html,
    p.plan_json as clinical_analysis,
    CASE 
        WHEN p.plan_html IS NOT NULL AND LENGTH(p.plan_html) > 0 THEN 'generated'
        ELSE 'pending'
    END as report_status,
    p.created_at,
    p.created_at as submission_date,
    p.created_at as viewed_at,  -- Placeholder
    false as archived,
    p.summary as report_summary,
    
    -- Practitioner notes fields
    pn.notes as practitioner_notes,
    pn.created_by as notes_updated_by,
    pn.created_at as notes_updated_at,
    
    -- Version info
    p.version,
    p.is_current,
    p.approved,
    p.approved_by,
    p.approved_at,
    
    -- AI generation metadata
    p.ai_model,
    p.prompt_tokens,
    p.completion_tokens,
    p.generation_time_ms,
    
    -- Form data from intake
    i.form_data,
    i.height_inches,
    i.weight_lbs,
    i.body_fat_percentage,
    i.primary_goals,
    i.medical_conditions,
    i.current_medications
    
FROM tt_weekly_plans p
JOIN master_patients mp ON p.patient_id = mp.id
LEFT JOIN tt_intakes i ON mp.id = i.patient_id
LEFT JOIN LATERAL (
    SELECT notes, created_by, created_at
    FROM tt_practitioner_notes
    WHERE patient_id = p.patient_id 
    AND week_number = p.week_number
    ORDER BY created_at DESC
    LIMIT 1
) pn ON true
WHERE p.is_current = true
ORDER BY p.created_at DESC;

-- Grant permissions
GRANT SELECT ON tt_reports TO authenticated;
REVOKE SELECT ON tt_reports FROM anon;

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_tt_reports_lookup ON tt_weekly_plans(patient_id, week_number, is_current);

COMMENT ON VIEW tt_reports IS 'Unified view for TT staff dashboard combining plans, patients, and notes';