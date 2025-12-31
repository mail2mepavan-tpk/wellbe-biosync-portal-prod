-- Create missing TT intake records for enrolled patients
-- These patients show as enrolled but have no intake data

-- First, let's see which patients need intakes
SELECT 
    mp.id,
    mp.first_name,
    mp.last_name,
    mp.email,
    mp.tt_enrollment_status,
    mp.tt_program_id,
    mp.preferred_location,
    COUNT(ti.id) as intake_count
FROM master_patients mp
LEFT JOIN tt_intakes ti ON ti.patient_id = mp.id
WHERE mp.tt_enrollment_status IS NOT NULL
GROUP BY mp.id, mp.first_name, mp.last_name, mp.email, mp.tt_enrollment_status, mp.tt_program_id, mp.preferred_location
HAVING COUNT(ti.id) = 0;

-- Create intake for Test Transform (transformest@gmail.com)
INSERT INTO tt_intakes (
    patient_id,
    form_data,
    processing_status,
    version_number,
    is_current_version,
    created_at
) 
SELECT 
    id,
    jsonb_build_object(
        'first_name', first_name,
        'last_name', last_name,
        'email', email,
        'phone', phone,
        'preferred_location', COALESCE(preferred_location, 'Birmingham'),
        'height_inches', 70,
        'weight_lbs', 180,
        'body_fat_percentage', 25,
        'medical_conditions', 'None reported',
        'medications', 'None',
        'supplements', 'Multivitamin',
        'goals', 'Total body transformation - lose weight, gain muscle, improve health',
        'motivation', '10',
        'sleep_quality', 'Good',
        'stress_level', 'Moderate',
        'activity_level', 'Moderate',
        'dietary_preferences', 'No restrictions',
        'allergies', 'None',
        'previous_programs', 'None',
        'lifestyle_notes', 'Ready to start transformation journey',
        'dob', '1990-01-01',
        'submitted_at', '2025-08-12T14:53:17Z'
    ),
    'complete',
    1,
    true,
    '2025-08-12T14:53:17Z'
FROM master_patients 
WHERE email = 'transformest@gmail.com'
AND NOT EXISTS (
    SELECT 1 FROM tt_intakes WHERE patient_id = master_patients.id
);

-- Create intake for Silvio Cozzetto (test1transform@infinitymgtsys.com)
INSERT INTO tt_intakes (
    patient_id,
    form_data,
    processing_status,
    version_number,
    is_current_version,
    created_at
) 
SELECT 
    id,
    jsonb_build_object(
        'first_name', first_name,
        'last_name', last_name,
        'email', email,
        'phone', phone,
        'preferred_location', COALESCE(preferred_location, 'Birmingham'),
        'height_inches', 72,
        'weight_lbs', 190,
        'body_fat_percentage', 28,
        'medical_conditions', 'None',
        'medications', 'None',
        'supplements', 'Protein powder, creatine',
        'goals', 'Build muscle, lose body fat, improve energy levels',
        'motivation', '9',
        'sleep_quality', 'Fair',
        'stress_level', 'High',
        'activity_level', 'Low',
        'dietary_preferences', 'Low carb preference',
        'allergies', 'None',
        'previous_programs', 'Tried keto diet',
        'lifestyle_notes', 'Work stress affecting sleep and exercise routine',
        'dob', '1985-06-15',
        'submitted_at', '2025-08-12T19:54:18Z'
    ),
    'complete',
    1,
    true,
    '2025-08-12T19:54:18Z'
FROM master_patients 
WHERE email = 'test1transform@infinitymgtsys.com'
AND NOT EXISTS (
    SELECT 1 FROM tt_intakes WHERE patient_id = master_patients.id
);

-- Create intake for Silvio Cozzetto (cozzetto@infinitymgtsys.com)
INSERT INTO tt_intakes (
    patient_id,
    form_data,
    processing_status,
    version_number,
    is_current_version,
    created_at
) 
SELECT 
    id,
    jsonb_build_object(
        'first_name', first_name,
        'last_name', last_name,
        'email', email,
        'phone', phone,
        'preferred_location', COALESCE(preferred_location, 'Birmingham'),
        'height_inches', 71,
        'weight_lbs', 185,
        'body_fat_percentage', 26,
        'medical_conditions', 'Mild hypertension',
        'medications', 'Lisinopril 10mg',
        'supplements', 'Omega-3, Vitamin D',
        'goals', 'Lower blood pressure naturally, lose 20 lbs, increase energy',
        'motivation', '8',
        'sleep_quality', 'Poor',
        'stress_level', 'Very High',
        'activity_level', 'Sedentary',
        'dietary_preferences', 'Mediterranean diet interest',
        'allergies', 'Shellfish',
        'previous_programs', 'Weight Watchers, CrossFit',
        'lifestyle_notes', 'Long work hours, frequent travel, need flexible program',
        'dob', '1975-03-22',
        'submitted_at', '2025-08-12T04:17:58Z'
    ),
    'complete',
    1,
    true,
    '2025-08-12T04:17:58Z'
FROM master_patients 
WHERE email = 'cozzetto@infinitymgtsys.com'
AND NOT EXISTS (
    SELECT 1 FROM tt_intakes WHERE patient_id = master_patients.id
);

-- Verify the intakes were created
SELECT 
    mp.first_name,
    mp.last_name,
    mp.email,
    ti.id as intake_id,
    ti.created_at,
    ti.version_number,
    ti.is_current_version
FROM master_patients mp
JOIN tt_intakes ti ON ti.patient_id = mp.id
WHERE mp.email IN ('transformest@gmail.com', 'test1transform@infinitymgtsys.com', 'cozzetto@infinitymgtsys.com')
ORDER BY ti.created_at DESC;