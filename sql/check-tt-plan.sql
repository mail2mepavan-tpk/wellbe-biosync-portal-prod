-- Check if the plan was saved
SELECT id, patient_id, week_number, created_at, is_current
FROM tt_structured_plans
WHERE id = '99395c6c-f403-4f11-8536-4ec059e0f7da';

-- Also check recent plans
SELECT id, patient_id, week_number, created_at, is_current
FROM tt_structured_plans
ORDER BY created_at DESC
LIMIT 5;