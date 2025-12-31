-- First, check the structure of tt_weekly_plans
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'tt_weekly_plans' 
ORDER BY ordinal_position;

-- Copy the plan from tt_structured_plans to tt_weekly_plans
INSERT INTO tt_weekly_plans (
    id,
    patient_id,
    week_number,
    status,
    created_at,
    created_by
)
SELECT 
    id,
    patient_id,
    week_number,
    'completed' as status,
    created_at,
    created_by
FROM tt_structured_plans
WHERE id = '99395c6c-f403-4f11-8536-4ec059e0f7da'
ON CONFLICT (id) DO NOTHING;