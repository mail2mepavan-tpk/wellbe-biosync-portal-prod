-- COMPLETE DATABASE SCHEMA FIX FOR BOOKING SYSTEM
-- This creates the proper database structure that the booking system expects

-- 1. CREATE MISSING CORE TABLES

-- LOCATIONS TABLE - Centralized location management
CREATE TABLE IF NOT EXISTS locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT UNIQUE NOT NULL,
    address TEXT,
    phone TEXT,
    hours JSONB, -- {"monday": {"open": "08:00", "close": "18:00"}, etc}
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert standard locations
INSERT INTO locations (name, address, phone, hours) VALUES
('Birmingham', '123 Main Street, Birmingham, MI 48009', '(248) 555-0101', 
 '{"monday": {"open": "08:00", "close": "18:00"}, "tuesday": {"open": "08:00", "close": "18:00"}, "wednesday": {"open": "08:00", "close": "18:00"}, "thursday": {"open": "08:00", "close": "18:00"}, "friday": {"open": "08:00", "close": "18:00"}, "saturday": {"open": "09:00", "close": "14:00"}}'::jsonb),
('Berkley', '456 Oak Avenue, Berkley, MI 48072', '(248) 555-0102',
 '{"monday": {"open": "08:00", "close": "18:00"}, "tuesday": {"open": "08:00", "close": "18:00"}, "wednesday": {"open": "08:00", "close": "18:00"}, "thursday": {"open": "08:00", "close": "18:00"}, "friday": {"open": "08:00", "close": "18:00"}, "saturday": {"open": "09:00", "close": "14:00"}}'::jsonb),
('UWM', '789 University Drive, Troy, MI 48084', '(248) 555-0103',
 '{"monday": {"open": "12:00", "close": "15:00"}, "tuesday": {"open": "09:00", "close": "16:00"}, "wednesday": {"open": "13:00", "close": "17:00"}, "thursday": {"open": "10:00", "close": "14:00"}, "friday": {"open": "11:00", "close": "15:00"}}'::jsonb)
ON CONFLICT (name) DO UPDATE SET 
    address = EXCLUDED.address,
    phone = EXCLUDED.phone,
    hours = EXCLUDED.hours;

-- 2. STANDARDIZE SERVICES TABLE
-- Ensure services table has all required columns for booking system
ALTER TABLE services 
ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'General',
ADD COLUMN IF NOT EXISTS description TEXT,
ADD COLUMN IF NOT EXISTS duration_minutes INTEGER DEFAULT 60,
ADD COLUMN IF NOT EXISTS base_price DECIMAL(10,2) DEFAULT 0.00,
ADD COLUMN IF NOT EXISTS is_active BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS allow_online_booking BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS sort_order INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- 3. CREATE SERVICE VARIATIONS TABLE
CREATE TABLE IF NOT EXISTS service_variations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_id UUID REFERENCES services(id) ON DELETE CASCADE,
    name TEXT NOT NULL, -- "30 minutes", "60 minutes", etc.
    duration_minutes INTEGER NOT NULL,
    price DECIMAL(10,2) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. FIX STAFF TABLE COMPATIBILITY
-- Add missing columns that booking system expects
ALTER TABLE staff 
ADD COLUMN IF NOT EXISTS name TEXT, -- Booking system expects 'name'
ADD COLUMN IF NOT EXISTS specialization TEXT,
ADD COLUMN IF NOT EXISTS assigned_services JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS service_assignments JSONB DEFAULT '[]'::jsonb,
ADD COLUMN IF NOT EXISTS assigned_locations JSONB DEFAULT '[]'::jsonb;

-- Sync existing full_name to name column for booking compatibility
UPDATE staff SET name = full_name WHERE name IS NULL OR name = '';
UPDATE staff SET specialization = role WHERE specialization IS NULL OR specialization = '';

-- 5. CREATE STAFF-SERVICE ASSIGNMENTS TABLE
CREATE TABLE IF NOT EXISTS staff_service_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    staff_id UUID REFERENCES staff(id) ON DELETE CASCADE,
    service_id UUID REFERENCES services(id) ON DELETE CASCADE,
    location_id UUID REFERENCES locations(id) ON DELETE CASCADE,
    schedule JSONB DEFAULT '{}'::jsonb, -- Weekly schedule for this location/service
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(staff_id, service_id, location_id)
);

-- 6. POPULATE SAMPLE DATA
-- Insert core services if they don't exist
INSERT INTO services (name, category, description, duration_minutes, base_price, allow_online_booking, sort_order) VALUES
('Therapeutic Massage', 'Massage', 'Professional therapeutic massage therapy', 60, 120.00, true, 1),
('Deep Tissue Massage', 'Massage', 'Intensive deep tissue massage therapy', 60, 140.00, true, 2),
('Chiropractic Adjustment', 'Chiropractic', 'Spinal adjustment and alignment', 30, 85.00, true, 3),
('IV Vitamin Therapy', 'IV Therapy', 'Intravenous vitamin and nutrient therapy', 45, 150.00, true, 4),
('Colon Hydrotherapy', 'Detox', 'Colon cleansing and detoxification', 60, 125.00, true, 5)
ON CONFLICT (name) DO UPDATE SET 
    category = EXCLUDED.category,
    description = EXCLUDED.description,
    duration_minutes = EXCLUDED.duration_minutes,
    base_price = EXCLUDED.base_price;

-- Insert service variations for massage services
WITH massage_service AS (
    SELECT id FROM services WHERE name = 'Therapeutic Massage' LIMIT 1
)
INSERT INTO service_variations (service_id, name, duration_minutes, price, sort_order) 
SELECT id, '30 Minutes', 30, 80.00, 1 FROM massage_service
UNION ALL
SELECT id, '60 Minutes', 60, 120.00, 2 FROM massage_service
UNION ALL
SELECT id, '90 Minutes', 90, 180.00, 3 FROM massage_service
ON CONFLICT DO NOTHING;

-- 7. POPULATE STAFF ASSIGNMENTS BASED ON EXISTING DATA
-- Update Silvio's data
UPDATE staff SET 
    specialization = 'Chiropractic',
    assigned_services = '["' || (SELECT id FROM services WHERE name = 'Chiropractic Adjustment' LIMIT 1) || '"]'::jsonb,
    assigned_locations = '["Birmingham", "Berkley", "UWM"]'::jsonb,
    service_assignments = '[
        {
            "service_id": "' || (SELECT id FROM services WHERE name = 'Chiropractic Adjustment' LIMIT 1) || '",
            "locations": [
                {
                    "location": "Birmingham",
                    "schedule": {
                        "monday": {"start": "08:00", "end": "17:00"},
                        "tuesday": {"start": "08:00", "end": "17:00"},
                        "wednesday": {"start": "08:00", "end": "17:00"},
                        "thursday": {"start": "08:00", "end": "17:00"},
                        "friday": {"start": "08:00", "end": "17:00"},
                        "saturday": {"start": "09:00", "end": "13:00"}
                    }
                },
                {
                    "location": "UWM",
                    "schedule": {
                        "monday": {"start": "12:00", "end": "15:00"},
                        "tuesday": {"start": "09:00", "end": "16:00"},
                        "wednesday": {"start": "13:00", "end": "17:00"},
                        "thursday": {"start": "10:00", "end": "14:00"},
                        "friday": {"start": "11:00", "end": "15:00"}
                    }
                }
            ]
        }
    ]'::jsonb
WHERE name = 'Silvio Cozzetto' OR full_name = 'Silvio Cozzetto';

-- Update Pontip's data
UPDATE staff SET 
    specialization = 'Massage Therapy',
    assigned_services = '["' || (SELECT id FROM services WHERE name = 'Therapeutic Massage' LIMIT 1) || '"]'::jsonb,
    assigned_locations = '["Birmingham", "Berkley"]'::jsonb,
    service_assignments = '[
        {
            "service_id": "' || (SELECT id FROM services WHERE name = 'Therapeutic Massage' LIMIT 1) || '",
            "locations": [
                {
                    "location": "Birmingham",
                    "schedule": {
                        "monday": {"start": "10:00", "end": "18:00"},
                        "tuesday": {"start": "09:00", "end": "15:00"},
                        "wednesday": {"start": "11:00", "end": "19:00"},
                        "thursday": {"start": "08:00", "end": "16:00"},
                        "friday": {"start": "12:00", "end": "20:00"},
                        "saturday": {"start": "09:00", "end": "13:00"}
                    }
                },
                {
                    "location": "Berkley",
                    "schedule": {
                        "monday": {"start": "14:00", "end": "18:00"},
                        "tuesday": {"start": "10:00", "end": "16:00"},
                        "wednesday": {"start": "09:00", "end": "13:00"},
                        "thursday": {"start": "15:00", "end": "19:00"},
                        "friday": {"start": "11:00", "end": "17:00"}
                    }
                }
            ]
        }
    ]'::jsonb
WHERE name = 'Pontip Randall' OR full_name = 'Pontip Randall';

-- 8. CREATE INDEXES FOR PERFORMANCE
CREATE INDEX IF NOT EXISTS idx_staff_service_assignments_staff_id ON staff_service_assignments(staff_id);
CREATE INDEX IF NOT EXISTS idx_staff_service_assignments_service_id ON staff_service_assignments(service_id);
CREATE INDEX IF NOT EXISTS idx_staff_service_assignments_location_id ON staff_service_assignments(location_id);
CREATE INDEX IF NOT EXISTS idx_service_variations_service_id ON service_variations(service_id);
CREATE INDEX IF NOT EXISTS idx_staff_name ON staff(name);
CREATE INDEX IF NOT EXISTS idx_services_active ON services(is_active);

-- 9. VERIFICATION QUERIES
-- Check that data is properly structured
SELECT 'LOCATIONS CHECK' as check_type, count(*) as count FROM locations WHERE is_active = true;
SELECT 'SERVICES CHECK' as check_type, count(*) as count FROM services WHERE is_active = true;
SELECT 'SERVICE VARIATIONS CHECK' as check_type, count(*) as count FROM service_variations WHERE is_active = true;
SELECT 'STAFF WITH ASSIGNMENTS CHECK' as check_type, count(*) as count FROM staff WHERE service_assignments IS NOT NULL AND service_assignments != '[]'::jsonb;

-- Final verification - show staff with their service assignments
SELECT 
    name,
    specialization,
    assigned_locations,
    jsonb_array_length(service_assignments) as assignment_count,
    service_assignments -> 0 -> 'service_id' as first_service_id,
    service_assignments -> 0 -> 'locations' -> 0 -> 'location' as first_location,
    service_assignments -> 0 -> 'locations' -> 0 -> 'schedule' -> 'monday' as monday_schedule
FROM staff 
WHERE service_assignments IS NOT NULL 
AND service_assignments != '[]'::jsonb
ORDER BY name;