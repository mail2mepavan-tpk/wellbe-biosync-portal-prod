-- Create service add-ons table for booking system
-- Run this in Supabase SQL Editor ONLY if you want to add real add-ons

-- Create service_addons table
CREATE TABLE IF NOT EXISTS service_addons (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    service_id UUID REFERENCES services(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    variation TEXT,
    description TEXT,
    price DECIMAL(10,2) NOT NULL DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_service_addons_service_id ON service_addons(service_id);
CREATE INDEX IF NOT EXISTS idx_service_addons_active ON service_addons(is_active);

-- Enable RLS
ALTER TABLE service_addons ENABLE ROW LEVEL SECURITY;

-- Public read access for booking system
CREATE POLICY "Public read service addons" ON service_addons FOR SELECT USING (true);

-- Admin write access
CREATE POLICY "Admins manage service addons" ON service_addons
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM staff_unified 
            WHERE username = current_setting('app.current_user', true) 
            AND is_admin = true
        )
    );

-- Grant permissions
GRANT ALL ON service_addons TO authenticated;

-- Add helpful comment
COMMENT ON TABLE service_addons IS 'Add-ons available for specific services in the booking system';

-- Example: Add some add-ons for Massage service (OPTIONAL - only run if you want them)
-- INSERT INTO service_addons (service_id, name, description, price)
-- SELECT s.id, 'Hot Stone Therapy', 'Heated stones to relieve tension', 20.00
-- FROM services s WHERE s.name = 'Massage - 60'
-- UNION ALL
-- SELECT s.id, 'Aromatherapy', 'Essential oils for enhanced relaxation', 15.00
-- FROM services s WHERE s.name = 'Massage - 60';

-- Check what was created
SELECT 'Service Add-ons Table Created' as status;
SELECT COUNT(*) as addon_count FROM service_addons;