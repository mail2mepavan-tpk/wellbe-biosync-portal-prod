-- Add missing columns to services table for booking system compatibility
-- This fixes the issue where massage and other services don't show up in booking

-- Add missing columns if they don't exist
ALTER TABLE services 
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS allow_online_booking BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS sort_order INTEGER DEFAULT 0;

-- Update existing services to be active and bookable
UPDATE services 
SET is_active = true, 
    allow_online_booking = true,
    sort_order = CASE 
        WHEN name ILIKE '%massage%' THEN 1
        WHEN name ILIKE '%chiropractic%' THEN 2
        WHEN name ILIKE '%iv%' OR name ILIKE '%therapy%' THEN 3
        WHEN name ILIKE '%blood%' OR name ILIKE '%lab%' THEN 4
        ELSE 99
    END
WHERE is_active IS NULL OR allow_online_booking IS NULL;

-- Ensure at least one massage service exists
INSERT INTO services (name, category, description, variations, assigned_staff, is_active, allow_online_booking, sort_order)
VALUES 
    ('Therapeutic Massage', 'Massage', 'Professional therapeutic massage to reduce tension and promote wellness.', 
     '[{"name": "30 Minutes", "duration": 30, "price": 80}, {"name": "60 Minutes", "duration": 60, "price": 120}, {"name": "90 Minutes", "duration": 90, "price": 180}]'::jsonb,
     '[]'::jsonb, true, true, 1),
    
    ('Chiropractic Adjustment', 'Chiropractic', 'Professional chiropractic adjustment to restore proper spinal alignment.', 
     '[{"name": "Quick Adjustment", "duration": 15, "price": 75}, {"name": "Comprehensive Treatment", "duration": 45, "price": 180}]'::jsonb,
     '[]'::jsonb, true, true, 2),
     
    ('BioSync Consultation', 'Consultation', 'Comprehensive health assessment and personalized wellness recommendations.', 
     '[{"name": "Initial Consultation", "duration": 60, "price": 200}, {"name": "Follow-up", "duration": 30, "price": 100}]'::jsonb,
     '[]'::jsonb, true, true, 3)

ON CONFLICT (name) DO UPDATE SET
    is_active = EXCLUDED.is_active,
    allow_online_booking = EXCLUDED.allow_online_booking,
    sort_order = EXCLUDED.sort_order;

-- Verify the results
SELECT name, category, is_active, allow_online_booking, sort_order 
FROM services 
ORDER BY sort_order, name;