-- Create Total Transformation Test Patient
-- Uses correct column names for master_patients table

-- Step 1: Create test patient in master_patients
INSERT INTO master_patients (
    id, 
    patient_id,
    first_name, 
    last_name, 
    email, 
    phone,
    patient_type,
    status
)
VALUES (
    gen_random_uuid(),
    'BW-2025-TT001',  -- Test patient ID
    'Test',
    'Patient TT',
    'tt.test@example.com',
    '555-0100',
    'active',
    'active'
) 
ON CONFLICT (patient_id) DO UPDATE
SET updated_at = NOW()
RETURNING id, patient_id, first_name || ' ' || last_name as full_name;

-- Step 2: Copy the UUID from above and use it here
-- Replace 'PATIENT_UUID_FROM_ABOVE' with the actual UUID returned

/*
INSERT INTO tt_intakes (
    patient_id,
    wake_time,
    bed_time,
    work_schedule,
    workout_location,
    meal_prep_preference,
    dietary_preference,
    height,
    weight,
    primary_goals,
    medical_conditions,
    current_medications,
    allergies,
    lifestyle_notes
) VALUES (
    'PATIENT_UUID_FROM_ABOVE',  -- <-- Replace this!
    '06:30',
    '22:00',
    '{"days": ["Mon","Tue","Wed","Thu","Fri"], "start": "09:00", "end": "17:30"}',
    'Home',
    'minimal',
    'keto',
    70,
    180,
    '["weight_loss", "energy_improvement", "mental_clarity"]',
    'None',
    'None',
    'None',
    'Test patient for Total Transformation system verification'
);
*/

-- Step 3: Verify the data
-- SELECT * FROM master_patients WHERE patient_id = 'BW-2025-TT001';
-- SELECT * FROM tt_intakes WHERE patient_id = 'YOUR_UUID';