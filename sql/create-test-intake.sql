-- Create a test intake for our test patient
INSERT INTO tt_intakes (
    patient_id,
    form_data,
    height,
    weight,
    primary_goals,
    wake_time,
    bed_time,
    dietary_preference,
    meal_prep_preference,
    workout_location,
    created_at,
    is_current_version
) VALUES (
    '55c3850c-8f71-4ecb-b860-697d2bdd8054',
    '{"test": true, "name": "Test Patient TT", "email": "test@example.com", "phone": "555-0123", "age": 35}'::jsonb,
    72,
    180,
    '["weight_loss", "muscle_gain"]'::jsonb,
    '06:30',
    '22:00',
    'keto',
    'minimal',
    'Home',
    NOW(),
    true
)
ON CONFLICT (patient_id) 
DO UPDATE SET is_current_version = true
RETURNING *;