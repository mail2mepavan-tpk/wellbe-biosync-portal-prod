-- Complete Service Database Schema (FIXED VERSION)
-- Purpose: Create ALL missing service-related tables
-- Date: 2025-10-30
-- Fixes: service_addons, service_locations, service_categories tables
-- FIXED: Removed reference to non-existent price_cents column

-- ===========================================
-- 1. SERVICE CATEGORIES TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS service_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    description TEXT,
    color_hex TEXT DEFAULT '#2196f3',
    icon_name TEXT,
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ===========================================
-- 2. SERVICE LOCATIONS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS service_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_id UUID NOT NULL REFERENCES services(id) ON DELETE CASCADE,
    location_code TEXT NOT NULL, -- 'BIRMINGHAM', 'BERKLEY', 'UWM'
    is_available BOOLEAN DEFAULT true,
    base_price_cents INTEGER DEFAULT 0,
    location_specific_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(service_id, location_code)
);

-- ===========================================
-- 3. SERVICE ADDONS TABLE
-- ===========================================
CREATE TABLE IF NOT EXISTS service_addons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_id UUID NOT NULL REFERENCES services(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    price_cents INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    is_required BOOLEAN DEFAULT false,
    max_quantity INTEGER DEFAULT 1,
    addon_type TEXT DEFAULT 'extra', -- 'extra', 'upgrade', 'extension'
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- ===========================================
-- 4. UPDATE SERVICES TABLE (add category support)
-- ===========================================
ALTER TABLE services ADD COLUMN IF NOT EXISTS category_id UUID REFERENCES service_categories(id);
ALTER TABLE services ADD COLUMN IF NOT EXISTS base_duration_minutes INTEGER DEFAULT 60;
ALTER TABLE services ADD COLUMN IF NOT EXISTS preparation_time_minutes INTEGER DEFAULT 0;
ALTER TABLE services ADD COLUMN IF NOT EXISTS cleanup_time_minutes INTEGER DEFAULT 0;

-- ===========================================
-- 5. CREATE INDEXES
-- ===========================================
CREATE INDEX IF NOT EXISTS idx_service_categories_active ON service_categories(is_active);
CREATE INDEX IF NOT EXISTS idx_service_categories_sort ON service_categories(sort_order);

CREATE INDEX IF NOT EXISTS idx_service_locations_service_id ON service_locations(service_id);
CREATE INDEX IF NOT EXISTS idx_service_locations_location ON service_locations(location_code);
CREATE INDEX IF NOT EXISTS idx_service_locations_available ON service_locations(is_available);

CREATE INDEX IF NOT EXISTS idx_service_addons_service_id ON service_addons(service_id);
CREATE INDEX IF NOT EXISTS idx_service_addons_active ON service_addons(is_active);
CREATE INDEX IF NOT EXISTS idx_service_addons_sort ON service_addons(sort_order);
CREATE INDEX IF NOT EXISTS idx_service_addons_type ON service_addons(addon_type);

CREATE INDEX IF NOT EXISTS idx_services_category ON services(category_id);

-- ===========================================
-- 6. CREATE UPDATE TRIGGERS
-- ===========================================
CREATE OR REPLACE FUNCTION update_service_tables_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_service_categories_updated_at 
    BEFORE UPDATE ON service_categories
    FOR EACH ROW 
    EXECUTE FUNCTION update_service_tables_updated_at();

CREATE TRIGGER update_service_locations_updated_at 
    BEFORE UPDATE ON service_locations
    FOR EACH ROW 
    EXECUTE FUNCTION update_service_tables_updated_at();

CREATE TRIGGER update_service_addons_updated_at 
    BEFORE UPDATE ON service_addons
    FOR EACH ROW 
    EXECUTE FUNCTION update_service_tables_updated_at();

-- ===========================================
-- 7. GRANT PERMISSIONS
-- ===========================================
GRANT ALL ON service_categories TO postgres;
GRANT ALL ON service_categories TO anon;
GRANT ALL ON service_categories TO authenticated;

GRANT ALL ON service_locations TO postgres;
GRANT ALL ON service_locations TO anon;
GRANT ALL ON service_locations TO authenticated;

GRANT ALL ON service_addons TO postgres;
GRANT ALL ON service_addons TO anon;
GRANT ALL ON service_addons TO authenticated;

-- ===========================================
-- 8. INSERT SAMPLE CATEGORIES
-- ===========================================
INSERT INTO service_categories (name, description, color_hex, sort_order) VALUES
    ('Massage Therapy', 'Therapeutic and relaxation massage services', '#4CAF50', 1),
    ('Chiropractic', 'Spinal adjustment and alignment services', '#2196F3', 2),
    ('Wellness', 'General wellness and health services', '#FF9800', 3),
    ('Aesthetic', 'Beauty and aesthetic treatments', '#E91E63', 4),
    ('Consultation', 'Health consultations and assessments', '#9C27B0', 5)
ON CONFLICT (name) DO NOTHING;

-- ===========================================
-- 9. POPULATE SERVICE LOCATIONS FOR EXISTING SERVICES
-- ===========================================
-- Add all existing services to all three locations by default
-- FIXED: Removed reference to non-existent price_cents column
INSERT INTO service_locations (service_id, location_code, is_available, base_price_cents)
SELECT 
    s.id as service_id,
    loc.code as location_code,
    true as is_available,
    0 as base_price_cents  -- Default to 0, can be updated later
FROM services s
CROSS JOIN (
    VALUES ('BIRMINGHAM'), ('BERKLEY'), ('UWM')
) AS loc(code)
WHERE NOT EXISTS (
    SELECT 1 FROM service_locations sl 
    WHERE sl.service_id = s.id AND sl.location_code = loc.code
);

-- ===========================================
-- 10. ADD SAMPLE ADDONS FOR EXISTING SERVICES
-- ===========================================
-- Add common add-ons for massage services
INSERT INTO service_addons (service_id, name, description, price_cents, sort_order, addon_type)
SELECT 
    s.id as service_id,
    addon.name,
    addon.description,
    addon.price_cents,
    addon.sort_order,
    addon.addon_type
FROM services s
CROSS JOIN (
    VALUES 
        ('Extended Session', 'Additional 30 minutes', 5000, 1, 'extension'),
        ('Hot Stone Upgrade', 'Add hot stones to your massage', 2500, 2, 'upgrade'),
        ('Aromatherapy', 'Essential oil enhancement', 1500, 3, 'extra'),
        ('Deep Tissue Focus', 'Extra attention to problem areas', 2000, 4, 'upgrade')
) AS addon(name, description, price_cents, sort_order, addon_type)
WHERE s.name ILIKE '%massage%'
AND NOT EXISTS (
    SELECT 1 FROM service_addons sa 
    WHERE sa.service_id = s.id AND sa.name = addon.name
)
LIMIT 20; -- Prevent too many inserts

-- ===========================================
-- 11. VERIFICATION QUERIES
-- ===========================================
-- Count records in each table
SELECT 
    'service_categories' as table_name,
    COUNT(*) as record_count,
    'Categories for organizing services' as description
FROM service_categories

UNION ALL

SELECT 
    'service_locations' as table_name,
    COUNT(*) as record_count,
    'Location availability for services' as description
FROM service_locations

UNION ALL

SELECT 
    'service_addons' as table_name,
    COUNT(*) as record_count,
    'Add-ons and extras for services' as description
FROM service_addons

ORDER BY table_name;

-- Show what columns exist in services table (for debugging)
SELECT 'Services table columns:' as info;
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'services' 
AND table_schema = 'public'
ORDER BY ordinal_position;

-- Show sample data
SELECT 'Sample Categories:' as info;
SELECT name, description, color_hex, sort_order FROM service_categories ORDER BY sort_order LIMIT 5;

SELECT 'Sample Locations:' as info;
SELECT 
    sl.location_code,
    s.name as service_name,
    sl.is_available,
    sl.base_price_cents
FROM service_locations sl
JOIN services s ON sl.service_id = s.id
ORDER BY sl.location_code, s.name
LIMIT 10;

SELECT 'Sample Add-ons:' as info;
SELECT 
    sa.name as addon_name,
    s.name as service_name,
    sa.price_cents,
    sa.addon_type
FROM service_addons sa
JOIN services s ON sa.service_id = s.id
ORDER BY s.name, sa.sort_order
LIMIT 10;

-- Final success message
DO $$
BEGIN
    RAISE NOTICE 'Service database schema deployment complete!';
    RAISE NOTICE 'Tables created: service_categories, service_locations, service_addons';
    RAISE NOTICE 'Sample data added for testing';
    RAISE NOTICE 'Service catalog pricing should now work without 404 errors';
    RAISE NOTICE 'NOTE: base_price_cents set to 0 by default - update as needed';
END $$;