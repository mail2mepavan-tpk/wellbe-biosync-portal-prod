-- ==========================================
-- STAGING SEED DATA FOR TESTING
-- Version: 1.0
-- Date: 2025-01-17
-- ==========================================
-- Run this ONLY on staging environment for QA testing
-- Creates fake patients, reports, and test scenarios

-- Clear existing test data (be careful!)
DELETE FROM biosync_reports WHERE patient_email LIKE '%@example.com';
DELETE FROM master_patients WHERE email LIKE '%@example.com';

-- ==========================================
-- TEST PATIENTS
-- ==========================================

-- Test Patient 1: Complete profile with payment
INSERT INTO master_patients (
    id,
    first_name,
    last_name,
    email,
    phone,
    patient_type,
    first_visit_location,
    referral_source,
    created_by
) VALUES (
    'a1111111-1111-1111-1111-111111111111',
    'John',
    'TestPatient',
    'john.test@example.com',
    '248-555-0001',
    'active',
    'Birmingham',
    'BioSync Form',
    'Staging Seed'
);

-- Test Patient 2: Duplicate email scenario
INSERT INTO master_patients (
    id,
    first_name,
    last_name,
    email,
    phone,
    patient_type,
    first_visit_location,
    referral_source,
    created_by
) VALUES (
    'a2222222-2222-2222-2222-222222222222',
    'Jane',
    'TestDuplicate',
    'jane.test@example.com',
    '248-555-0002',
    'prospective',
    'Berkley',
    'BioSync Form',
    'Staging Seed'
);

-- Test Patient 3: No email scenario
INSERT INTO master_patients (
    id,
    first_name,
    last_name,
    email,
    phone,
    patient_type,
    first_visit_location,
    referral_source,
    created_by
) VALUES (
    'a3333333-3333-3333-3333-333333333333',
    'Bob',
    'NoEmail',
    NULL,
    '248-555-0003',
    'prospective',
    'UWM',
    'BioSync Form',
    'Staging Seed'
);

-- ==========================================
-- BIOSYNC REPORTS
-- ==========================================

-- Report 1: Paid and complete
INSERT INTO biosync_reports (
    id,
    patient_name,
    patient_email,
    patient_phone,
    form_data,
    report_status,
    master_patient_id,
    payment_status,
    preferred_location,
    version_number,
    is_current_version
) VALUES (
    'b1111111-1111-1111-1111-111111111111',
    'John TestPatient',
    'john.test@example.com',
    '248-555-0001',
    '{
        "first_name": "John",
        "last_name": "TestPatient",
        "dob": "1980-01-15",
        "chief_complaint": "Fatigue and low energy",
        "goals": ["weight_loss", "energy", "hormone_optimization"],
        "medications": ["Vitamin D", "Omega 3"],
        "conditions": ["hypothyroid"],
        "preferred_location": "Birmingham"
    }'::jsonb,
    'generated',
    'a1111111-1111-1111-1111-111111111111',
    'paid',
    'Birmingham',
    1,
    true
);

-- Report 2: Pending payment
INSERT INTO biosync_reports (
    id,
    patient_name,
    patient_email,
    patient_phone,
    form_data,
    report_status,
    master_patient_id,
    payment_status,
    preferred_location,
    version_number,
    is_current_version
) VALUES (
    'b2222222-2222-2222-2222-222222222222',
    'Jane TestDuplicate',
    'jane.test@example.com',
    '248-555-0002',
    '{
        "first_name": "Jane",
        "last_name": "TestDuplicate",
        "dob": "1985-06-20",
        "chief_complaint": "Weight management",
        "goals": ["weight_loss", "nutrition"],
        "medications": [],
        "conditions": ["pre_diabetes"],
        "preferred_location": "Berkley"
    }'::jsonb,
    'generated',
    'a2222222-2222-2222-2222-222222222222',
    'pending',
    'Berkley',
    1,
    true
);

-- ==========================================
-- SERVICES & TAGS
-- ==========================================

-- Services for John (paid)
INSERT INTO master_patient_services (
    patient_id,
    service_name,
    service_category,
    status,
    first_inquiry_date,
    preferred_location,
    service_notes
) VALUES 
    ('a1111111-1111-1111-1111-111111111111', 'BioSync Consultation', 'program', 'active', CURRENT_DATE, 'Birmingham', 'Paid and scheduled'),
    ('a1111111-1111-1111-1111-111111111111', 'Hormone Optimization', 'treatment', 'interested', CURRENT_DATE, 'Birmingham', 'Discussed during consult');

-- Services for Jane (pending)
INSERT INTO master_patient_services (
    patient_id,
    service_name,
    service_category,
    status,
    first_inquiry_date,
    preferred_location,
    service_notes
) VALUES 
    ('a2222222-2222-2222-2222-222222222222', 'BioSync Consultation', 'program', 'interested', CURRENT_DATE, 'Berkley', 'Awaiting payment'),
    ('a2222222-2222-2222-2222-222222222222', 'Weight Loss Program', 'treatment', 'interested', CURRENT_DATE, 'Berkley', 'Primary goal');

-- Tags
INSERT INTO master_patient_tags (patient_id, tag_name, tag_category, added_by) VALUES
    ('a1111111-1111-1111-1111-111111111111', 'BioSync', 'program', 'Staging Seed'),
    ('a1111111-1111-1111-1111-111111111111', 'Payment: paid', 'administrative', 'Staging Seed'),
    ('a1111111-1111-1111-1111-111111111111', 'Preferred Location: Birmingham', 'administrative', 'Staging Seed'),
    ('a2222222-2222-2222-2222-222222222222', 'BioSync', 'program', 'Staging Seed'),
    ('a2222222-2222-2222-2222-222222222222', 'Payment: pending', 'administrative', 'Staging Seed'),
    ('a2222222-2222-2222-2222-222222222222', 'Preferred Location: Berkley', 'administrative', 'Staging Seed');

-- ==========================================
-- TEST PAYMENTS
-- ==========================================

INSERT INTO master_patient_payments (
    patient_id,
    biosync_report_id,
    stripe_payment_intent_id,
    amount_cents,
    currency,
    status,
    paid_at,
    created_by,
    notes
) VALUES (
    'a1111111-1111-1111-1111-111111111111',
    'b1111111-1111-1111-1111-111111111111',
    'pi_test_completed_12345',
    29700,
    'usd',
    'succeeded',
    NOW() - INTERVAL '1 day',
    'Staging Seed',
    'Test payment for BioSync Consultation'
);

-- ==========================================
-- TEST NOTES
-- ==========================================

INSERT INTO master_patient_notes (
    patient_id,
    note_type,
    note_content,
    is_private,
    created_by
) VALUES 
    ('a1111111-1111-1111-1111-111111111111', 'clinical', 'Patient presents with classic hypothyroid symptoms. Recommend full thyroid panel.', false, 'Dr. Test'),
    ('a1111111-1111-1111-1111-111111111111', 'general', 'Very motivated patient, good candidate for hormone optimization.', false, 'Clinical Staff'),
    ('a1111111-1111-1111-1111-111111111111', 'private', 'Insurance verification pending.', true, 'Admin');

-- ==========================================
-- TEST UPLOADS
-- ==========================================

INSERT INTO master_patient_uploads (
    patient_id,
    upload_category,
    file_name,
    file_type,
    file_size,
    storage_path,
    visibility,
    uploaded_by,
    notes
) VALUES 
    ('a1111111-1111-1111-1111-111111111111', 'lab_results', 'thyroid_panel_2025.pdf', 'application/pdf', 245632, '/patients/a1111111-1111-1111-1111-111111111111/biosync/b1111111-1111-1111-1111-111111111111/thyroid_panel_2025.pdf', 'patient_visible', 'Clinical Staff', 'TSH elevated at 6.2'),
    ('a1111111-1111-1111-1111-111111111111', 'clinical_notes', 'consultation_notes.pdf', 'application/pdf', 189456, '/patients/a1111111-1111-1111-1111-111111111111/biosync/b1111111-1111-1111-1111-111111111111/consultation_notes.pdf', 'private', 'Dr. Test', 'Internal clinical notes');

-- ==========================================
-- TOTAL TRANSFORMATION TEST
-- ==========================================

-- Add TT service for John
INSERT INTO master_patient_services (
    patient_id,
    service_name,
    service_category,
    status,
    first_inquiry_date,
    preferred_location,
    service_notes
) VALUES 
    ('a1111111-1111-1111-1111-111111111111', 'Total Transformation', 'program', 'active', CURRENT_DATE, 'Birmingham', 'Started 12-week program');

-- Add TT progress records
INSERT INTO master_patient_tt_progress (
    patient_id,
    week_number,
    status,
    survey_json,
    ai_draft,
    final_plan
) VALUES 
    ('a1111111-1111-1111-1111-111111111111', 1, 'completed', 
     '{"weight": 195, "energy_level": 6, "sleep_quality": 7, "adherence": "good"}'::jsonb,
     '{"meal_plan": "1800 cal anti-inflammatory", "supplements": ["Vitamin D", "Omega-3", "Magnesium"], "exercise": "3x week strength training"}'::jsonb,
     '{"meal_plan": "1800 cal anti-inflammatory", "supplements": ["Vitamin D 5000IU", "Omega-3 2g", "Magnesium 400mg"], "exercise": "3x week strength training + daily walks"}'::jsonb
    ),
    ('a1111111-1111-1111-1111-111111111111', 2, 'sent', 
     NULL,
     '{"meal_plan": "Continue 1800 cal", "supplements": "Same as week 1", "exercise": "Increase to 4x week"}'::jsonb,
     NULL
    );

-- ==========================================
-- AUDIT LOG SAMPLES
-- ==========================================

INSERT INTO audit_log (
    actor,
    action,
    table_name,
    row_pk,
    after_data
) VALUES 
    ('dr.test@bewelllifestylecenters.com', 'UPDATE', 'master_patients', 'a1111111-1111-1111-1111-111111111111', '{"patient_type": "active"}'::jsonb),
    ('admin@bewelllifestylecenters.com', 'INSERT', 'master_patient_notes', 'a1111111-1111-1111-1111-111111111111', '{"note_type": "clinical"}'::jsonb),
    ('Stripe Webhook', 'PAYMENT_RECEIVED', 'master_patient_payments', 'a1111111-1111-1111-1111-111111111111', '{"amount": 297, "payment_intent_id": "pi_test_completed_12345"}'::jsonb);

-- ==========================================
-- VERIFICATION
-- ==========================================

SELECT 
    'Test data created successfully!' as message,
    (SELECT COUNT(*) FROM master_patients WHERE email LIKE '%@example.com') as test_patients,
    (SELECT COUNT(*) FROM biosync_reports WHERE patient_email LIKE '%@example.com') as test_reports,
    (SELECT COUNT(*) FROM master_patient_services WHERE patient_id IN (SELECT id FROM master_patients WHERE email LIKE '%@example.com')) as test_services,
    (SELECT COUNT(*) FROM master_patient_tags WHERE patient_id IN (SELECT id FROM master_patients WHERE email LIKE '%@example.com')) as test_tags;