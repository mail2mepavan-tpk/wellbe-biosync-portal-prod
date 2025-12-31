-- COPY AND PASTE THIS INTO SUPABASE SQL EDITOR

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
CREATE POLICY IF NOT EXISTS "Public read service addons" ON service_addons FOR SELECT USING (true);

-- Admin write access (simplified for now)
CREATE POLICY IF NOT EXISTS "Public write service addons" ON service_addons FOR ALL USING (true);

-- Grant permissions
GRANT ALL ON service_addons TO authenticated;
GRANT ALL ON service_addons TO anon;

-- Add helpful comment
COMMENT ON TABLE service_addons IS 'Add-ons available for specific services in the booking system';

-- Check what was created
SELECT 'Service Add-ons Table Created Successfully' as status;
SELECT COUNT(*) as addon_count FROM service_addons;