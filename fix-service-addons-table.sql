-- Fix Service Add-ons Table
-- Purpose: Create missing service_addons table for service catalog pricing
-- Date: 2025-10-30

-- Create the service_addons table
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
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_service_addons_service_id ON service_addons(service_id);
CREATE INDEX IF NOT EXISTS idx_service_addons_active ON service_addons(is_active);
CREATE INDEX IF NOT EXISTS idx_service_addons_sort ON service_addons(sort_order);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_service_addons_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_service_addons_updated_at 
    BEFORE UPDATE ON service_addons
    FOR EACH ROW 
    EXECUTE FUNCTION update_service_addons_updated_at();

-- Grant permissions
GRANT ALL ON service_addons TO postgres;
GRANT ALL ON service_addons TO anon;
GRANT ALL ON service_addons TO authenticated;

-- Add some sample add-ons for testing (optional)
-- INSERT INTO service_addons (service_id, name, description, price_cents, sort_order, is_active) 
-- SELECT 
--     id as service_id,
--     'Extended Session' as name,
--     'Additional 30 minutes' as description,
--     5000 as price_cents,
--     1 as sort_order,
--     true as is_active
-- FROM services 
-- WHERE name ILIKE '%massage%' 
-- LIMIT 1;

-- Verification query
SELECT 
    'service_addons table created successfully' as status,
    COUNT(*) as total_columns
FROM information_schema.columns 
WHERE table_name = 'service_addons' 
AND table_schema = 'public';

-- Show table structure
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'service_addons' 
AND table_schema = 'public'
ORDER BY ordinal_position;