-- Create a view to map tt_structured_plans to tt_weekly_plans for backward compatibility
CREATE OR REPLACE VIEW tt_weekly_plans AS
SELECT 
    id,
    patient_id,
    week_number,
    created_at,
    created_by,
    is_current,
    version,
    'completed' as status,
    daily_structure,
    meal_structure,
    workout_plan,
    supplement_schedule,
    evening_routine,
    weekly_assessment_form,
    lab_date,
    bloodwork_insights,
    peptide_rotation,
    grocery_list,
    supplement_glossary,
    html_render
FROM tt_structured_plans;