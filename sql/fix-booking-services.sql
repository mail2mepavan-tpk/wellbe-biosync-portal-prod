-- Fix booking system service issues
-- Run this in Supabase SQL Editor

-- First, check what's currently in the services table
SELECT id, name, is_active, allow_online_booking, service_type FROM services;

-- If allow_online_booking column doesn't exist, add it
ALTER TABLE services ADD COLUMN IF NOT EXISTS allow_online_booking BOOLEAN DEFAULT true;

-- If service_type column doesn't exist, add it
ALTER TABLE services ADD COLUMN IF NOT EXISTS service_type TEXT DEFAULT 'service';

-- Update existing services to be bookable online
UPDATE services 
SET allow_online_booking = true,
    service_type = 'service'
WHERE is_active = true;

-- If the Massage service exists but isn't bookable, fix it
UPDATE services 
SET allow_online_booking = true,
    service_type = 'service'
WHERE name ILIKE '%massage%';

-- Add some basic services if they don't exist
INSERT INTO services (name, description, price, duration_minutes, is_active, allow_online_booking, service_type, locations)
SELECT 'Chiropractic Adjustment', 'Spinal adjustment and alignment', 125, 30, true, true, 'service', ARRAY['Birmingham', 'Berkley', 'UWM']
WHERE NOT EXISTS (SELECT 1 FROM services WHERE name = 'Chiropractic Adjustment');

INSERT INTO services (name, description, price, duration_minutes, is_active, allow_online_booking, service_type, locations)
SELECT 'Massage Therapy - 60 min', 'Full body therapeutic massage', 125, 60, true, true, 'service', ARRAY['Birmingham', 'Berkley', 'UWM']
WHERE NOT EXISTS (SELECT 1 FROM services WHERE name = 'Massage Therapy - 60 min');

INSERT INTO services (name, description, price, duration_minutes, is_active, allow_online_booking, service_type, locations)
SELECT 'IV Vitamin Therapy', 'Vitamin infusion therapy', 150, 45, true, true, 'service', ARRAY['Birmingham', 'Berkley', 'UWM']
WHERE NOT EXISTS (SELECT 1 FROM services WHERE name = 'IV Vitamin Therapy');

-- Verify the changes
SELECT id, name, is_active, allow_online_booking, service_type FROM services WHERE is_active = true;