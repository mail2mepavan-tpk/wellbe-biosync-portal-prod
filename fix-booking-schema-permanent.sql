-- PERMANENT FIX: Create proper service_variations table and migrate data
-- This creates the relational structure the booking system expects

-- 1. Create service_variations table with proper structure
CREATE TABLE IF NOT EXISTS service_variations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_id UUID NOT NULL REFERENCES services(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    duration_minutes INTEGER,
    price DECIMAL(10,2),
    is_active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Enable Row Level Security (for consistency)
ALTER TABLE service_variations ENABLE ROW LEVEL SECURITY;

-- 3. Create policies for service_variations
CREATE POLICY "Enable all access for service_variations" ON service_variations
    FOR ALL USING (true) WITH CHECK (true);

-- 4. Create indexes for performance
CREATE INDEX idx_service_variations_service_id ON service_variations(service_id);
CREATE INDEX idx_service_variations_active ON service_variations(is_active);
CREATE INDEX idx_service_variations_sort ON service_variations(sort_order);

-- 5. Migrate existing variation data from JSONB to relational table
INSERT INTO service_variations (service_id, name, duration_minutes, price, sort_order)
SELECT 
    s.id as service_id,
    variation->>'name' as name,
    COALESCE((variation->>'duration')::INTEGER, s.duration, 60) as duration_minutes,
    (variation->>'price')::DECIMAL(10,2) as price,
    ROW_NUMBER() OVER (PARTITION BY s.id ORDER BY variation->>'name') as sort_order
FROM services s,
LATERAL jsonb_array_elements(s.variations) as variation
WHERE s.variations IS NOT NULL 
AND jsonb_array_length(s.variations) > 0
ON CONFLICT DO NOTHING;

-- 6. Add missing columns to services table if needed
ALTER TABLE services ADD COLUMN IF NOT EXISTS duration_minutes INTEGER;
ALTER TABLE services ADD COLUMN IF NOT EXISTS base_price DECIMAL(10,2);
ALTER TABLE services ADD COLUMN IF NOT EXISTS allow_online_booking BOOLEAN DEFAULT true;
ALTER TABLE services ADD COLUMN IF NOT EXISTS sort_order INTEGER DEFAULT 0;

-- 7. Update existing services with proper values
UPDATE services 
SET 
    duration_minutes = COALESCE(duration_minutes, duration, 60),
    base_price = COALESCE(base_price, price, 0),
    allow_online_booking = COALESCE(allow_online_booking, true),
    sort_order = COALESCE(sort_order, 0)
WHERE duration_minutes IS NULL OR base_price IS NULL;

-- 8. Create updated_at trigger for service_variations
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_service_variations_updated_at 
    BEFORE UPDATE ON service_variations 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 9. Verification queries
-- Check that variations were migrated properly
SELECT 
    s.name as service_name,
    COUNT(sv.id) as variation_count,
    STRING_AGG(sv.name, ', ') as variations
FROM services s
LEFT JOIN service_variations sv ON s.id = sv.service_id
GROUP BY s.id, s.name
ORDER BY s.name;

-- Check that all expected columns exist
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'services' 
AND column_name IN ('duration_minutes', 'base_price', 'allow_online_booking', 'sort_order')
ORDER BY column_name;

SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'service_variations'
ORDER BY ordinal_position;