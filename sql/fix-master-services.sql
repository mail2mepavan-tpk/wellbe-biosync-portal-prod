-- Fix Master Services Table with ACTUAL Be Well Services
-- Delete the made-up services and insert the real ones from the patient intake form

-- First, clear out the incorrect services
DELETE FROM public.master_services;

-- Insert the ACTUAL Be Well services from the patient intake form
INSERT INTO public.master_services (service_code, service_name, service_category, description) VALUES
    ('CHIRO', 'Chiropractic', 'chiropractic', 'Chiropractic care and adjustments'),
    ('DRYNEEDLE', 'Dry Needling', 'therapy', 'Trigger point dry needling therapy'),
    ('CUPPING', 'Cupping', 'therapy', 'Traditional cupping therapy'),
    ('COMPRESS', 'Compression Therapy', 'therapy', 'Pneumatic compression therapy'),
    ('ESTIM', 'Electric Stim / Ultrasound Therapy', 'therapy', 'Electrical stimulation and ultrasound therapy'),
    ('REDLIGHT', 'Red Light / Laser Pain Treatment', 'therapy', 'Red light and laser therapy for pain'),
    ('MASSAGE', 'Massage Therapy', 'therapy', 'Therapeutic massage'),
    ('COLON', 'Colon Hydrotherapy', 'wellness', 'Colon cleansing therapy'),
    ('IVTHERAPY', 'IV Vitamin Therapy', 'wellness', 'Intravenous vitamin therapy'),
    ('VITINJECT', 'Vitamin Injection', 'wellness', 'Vitamin injections'),
    ('PEPTIDE', 'Peptide Therapy', 'wellness', 'Peptide hormone therapy'),
    ('BLOODTEST', 'Blood / Urine Testing', 'diagnostic', 'Laboratory testing services'),
    ('NUTRITION', 'Nutrition Assistance', 'wellness', 'Nutritional counseling and support'),
    ('TRANSFORM', 'Be Well Total Transformation', 'program', '12-week comprehensive wellness program')
ON CONFLICT (service_code) DO NOTHING;

-- Also add BioSync Consultation and BioSync Consultation from daily entry
INSERT INTO public.master_services (service_code, service_name, service_category, description) VALUES
    ('BIOSYNC', 'BioSync Consultation', 'program', 'Comprehensive health assessment and personalized plan'),
    ('BLOODLABS', 'Blood Labs', 'diagnostic', 'Comprehensive blood work and analysis')
ON CONFLICT (service_code) DO NOTHING;

-- Verify the correct services
SELECT service_code, service_name, service_category 
FROM master_services 
ORDER BY 
    CASE service_category
        WHEN 'chiropractic' THEN 1
        WHEN 'therapy' THEN 2
        WHEN 'wellness' THEN 3
        WHEN 'diagnostic' THEN 4
        WHEN 'program' THEN 5
    END,
    service_name;