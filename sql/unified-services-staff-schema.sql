-- Unified Services & Staff Management Schema
-- Creates tables for the unified system with variations and bidirectional relationships

-- Services table with variations support
CREATE TABLE IF NOT EXISTS services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    variations JSONB DEFAULT '[]'::jsonb, -- Array of {name, duration, price} objects
    assigned_staff JSONB DEFAULT '[]'::jsonb, -- Array of staff IDs
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Staff table with service assignments
CREATE TABLE IF NOT EXISTS staff (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    title TEXT,
    email TEXT,
    phone TEXT,
    specialization TEXT,
    assigned_services JSONB DEFAULT '[]'::jsonb, -- Array of service IDs
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Update appointments table to support service variations
ALTER TABLE appointments 
ADD COLUMN IF NOT EXISTS service_variation JSONB,
ADD COLUMN IF NOT EXISTS assigned_staff_id UUID REFERENCES staff(id);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_services_category ON services(category);
CREATE INDEX IF NOT EXISTS idx_staff_specialization ON staff(specialization);
CREATE INDEX IF NOT EXISTS idx_appointments_service_id ON appointments(service_id);
CREATE INDEX IF NOT EXISTS idx_appointments_staff_id ON appointments(assigned_staff_id);

-- Insert sample data for demonstration
INSERT INTO services (name, category, description, variations, assigned_staff) VALUES
('Chiropractic Adjustment', 'Chiropractic', 'Professional chiropractic adjustment to restore proper spinal alignment and reduce pain.', 
 '[{"name": "Quick Adjustment", "duration": 15, "price": 75}, {"name": "Full Examination", "duration": 30, "price": 120}, {"name": "Comprehensive Treatment", "duration": 45, "price": 180}]'::jsonb, 
 '[]'::jsonb),

('Therapeutic Massage', 'Massage', 'Relaxing and therapeutic massage to reduce tension and promote wellness.', 
 '[{"name": "30 Minutes", "duration": 30, "price": 80}, {"name": "60 Minutes", "duration": 60, "price": 120}, {"name": "90 Minutes", "duration": 90, "price": 180}, {"name": "2 Hours", "duration": 120, "price": 240}]'::jsonb, 
 '[]'::jsonb),

('IV Vitamin Therapy', 'IV Therapy', 'Intravenous vitamin and nutrient therapy for optimal wellness and energy.', 
 '[{"name": "Energy Boost", "duration": 30, "price": 150}, {"name": "Immune Support", "duration": 45, "price": 180}, {"name": "Athletic Recovery", "duration": 60, "price": 220}]'::jsonb, 
 '[]'::jsonb),

('Comprehensive Blood Panel', 'Blood Work', 'Complete blood analysis including vitamins, hormones, and health markers.', 
 '[{"name": "Basic Panel", "duration": 15, "price": 200}, {"name": "Advanced Panel", "duration": 15, "price": 350}, {"name": "Complete Wellness Panel", "duration": 20, "price": 500}]'::jsonb, 
 '[]'::jsonb)

ON CONFLICT (id) DO NOTHING;

INSERT INTO staff (name, title, email, phone, specialization, assigned_services) VALUES
('Dr. Sarah Johnson', 'Licensed Chiropractor', 'sarah@bewelllifestylecenters.com', '(555) 123-4567', 'Chiropractic', '[]'::jsonb),
('Michael Chen, LMT', 'Licensed Massage Therapist', 'michael@bewelllifestylecenters.com', '(555) 234-5678', 'Massage Therapy', '[]'::jsonb),
('Nurse Jennifer Davis', 'Registered Nurse', 'jennifer@bewelllifestylecenters.com', '(555) 345-6789', 'IV Therapy', '[]'::jsonb),
('Dr. Robert Smith', 'Medical Doctor', 'robert@bewelllifestylecenters.com', '(555) 456-7890', 'Blood Work', '[]'::jsonb)

ON CONFLICT (id) DO NOTHING;