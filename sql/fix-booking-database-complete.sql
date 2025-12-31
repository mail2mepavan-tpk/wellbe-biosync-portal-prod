-- Complete Database Fix for Booking System
-- This script creates all missing tables and columns needed for the booking system

-- Create service_add_ons table if it doesn't exist
CREATE TABLE IF NOT EXISTS service_add_ons (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    service_id UUID REFERENCES services(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    price DECIMAL(10, 2) NOT NULL DEFAULT 0,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Add missing columns to services table
DO $$ 
BEGIN
    -- Add cancellation_fee if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'services' AND column_name = 'cancellation_fee'
    ) THEN
        ALTER TABLE services ADD COLUMN cancellation_fee DECIMAL(10, 2);
    END IF;

    -- Add cancellation_notice_hours if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'services' AND column_name = 'cancellation_notice_hours'
    ) THEN
        ALTER TABLE services ADD COLUMN cancellation_notice_hours INTEGER DEFAULT 24;
    END IF;

    -- Add locations if it doesn't exist (array of text)
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'services' AND column_name = 'locations'
    ) THEN
        ALTER TABLE services ADD COLUMN locations TEXT[] DEFAULT ARRAY['Birmingham', 'Berkley', 'UWM'];
    END IF;

    -- Add extended_duration if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'services' AND column_name = 'extended_duration'
    ) THEN
        ALTER TABLE services ADD COLUMN extended_duration INTEGER;
    END IF;

    -- Add extended_price if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'services' AND column_name = 'extended_price'
    ) THEN
        ALTER TABLE services ADD COLUMN extended_price DECIMAL(10, 2);
    END IF;

    -- Add requires_deposit if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'services' AND column_name = 'requires_deposit'
    ) THEN
        ALTER TABLE services ADD COLUMN requires_deposit BOOLEAN DEFAULT false;
    END IF;

    -- Add deposit_amount if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'services' AND column_name = 'deposit_amount'
    ) THEN
        ALTER TABLE services ADD COLUMN deposit_amount DECIMAL(10, 2) DEFAULT 50;
    END IF;

    -- Add deposit_type if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'services' AND column_name = 'deposit_type'
    ) THEN
        ALTER TABLE services ADD COLUMN deposit_type VARCHAR(50) DEFAULT 'fixed';
    END IF;

    -- Add full_payment_required if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'services' AND column_name = 'full_payment_required'
    ) THEN
        ALTER TABLE services ADD COLUMN full_payment_required BOOLEAN DEFAULT false;
    END IF;

    -- Add insurance_accepted if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'services' AND column_name = 'insurance_accepted'
    ) THEN
        ALTER TABLE services ADD COLUMN insurance_accepted BOOLEAN DEFAULT false;
    END IF;

    -- Add member_price if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'services' AND column_name = 'member_price'
    ) THEN
        ALTER TABLE services ADD COLUMN member_price DECIMAL(10, 2);
    END IF;

    -- Add allow_online_booking if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'services' AND column_name = 'allow_online_booking'
    ) THEN
        ALTER TABLE services ADD COLUMN allow_online_booking BOOLEAN DEFAULT true;
    END IF;

    -- Add sort_order if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'services' AND column_name = 'sort_order'
    ) THEN
        ALTER TABLE services ADD COLUMN sort_order INTEGER DEFAULT 0;
    END IF;

    -- Add category if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'services' AND column_name = 'category'
    ) THEN
        ALTER TABLE services ADD COLUMN category VARCHAR(100);
    END IF;

    -- Add updated_at if it doesn't exist
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'services' AND column_name = 'updated_at'
    ) THEN
        ALTER TABLE services ADD COLUMN updated_at TIMESTAMP WITH TIME ZONE DEFAULT now();
    END IF;
END $$;

-- Enable RLS on service_add_ons table
ALTER TABLE service_add_ons ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for service_add_ons
DROP POLICY IF EXISTS "Allow public to read active add-ons" ON service_add_ons;
CREATE POLICY "Allow public to read active add-ons" ON service_add_ons
    FOR SELECT
    USING (is_active = true);

DROP POLICY IF EXISTS "Allow authenticated users to manage add-ons" ON service_add_ons;
CREATE POLICY "Allow authenticated users to manage add-ons" ON service_add_ons
    FOR ALL
    USING (auth.role() = 'authenticated');

-- Grant permissions for service_add_ons
GRANT SELECT ON service_add_ons TO anon;
GRANT ALL ON service_add_ons TO authenticated;

-- Enable RLS on services table if not already enabled
ALTER TABLE services ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (to avoid conflicts)
DROP POLICY IF EXISTS "Allow public to read active services" ON services;
DROP POLICY IF EXISTS "Allow authenticated users to manage services" ON services;

-- Create policy to allow anyone (including anonymous users) to read active services
CREATE POLICY "Allow public to read active services" ON services
    FOR SELECT
    USING (is_active = true);

-- Create policy to allow authenticated users to manage services
CREATE POLICY "Allow authenticated users to manage services" ON services
    FOR ALL
    USING (auth.role() = 'authenticated');

-- Grant necessary permissions
GRANT SELECT ON services TO anon;
GRANT ALL ON services TO authenticated;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_services_active_booking ON services(is_active, allow_online_booking);
CREATE INDEX IF NOT EXISTS idx_service_add_ons_active ON service_add_ons(service_id, is_active);

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Add triggers to update updated_at on modification
DROP TRIGGER IF EXISTS update_services_updated_at ON services;
CREATE TRIGGER update_services_updated_at BEFORE UPDATE ON services
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_service_add_ons_updated_at ON service_add_ons;
CREATE TRIGGER update_service_add_ons_updated_at BEFORE UPDATE ON service_add_ons
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert some sample services if none exist
INSERT INTO services (name, description, duration, price, is_active, allow_online_booking, locations, category)
SELECT * FROM (VALUES
    ('Initial Consultation', 'Comprehensive health assessment and treatment plan', 60, 150, true, true, ARRAY['Birmingham', 'Berkley', 'UWM'], 'Consultation'),
    ('Follow-up Visit', 'Review progress and adjust treatment', 30, 95, true, true, ARRAY['Birmingham', 'Berkley', 'UWM'], 'Consultation'),
    ('Chiropractic Adjustment', 'Spinal adjustment and alignment', 30, 85, true, true, ARRAY['Birmingham', 'Berkley'], 'Chiropractic'),
    ('Massage Therapy', 'Therapeutic massage for pain relief', 60, 120, true, true, ARRAY['Birmingham', 'UWM'], 'Wellness'),
    ('Acupuncture', 'Traditional Chinese medicine treatment', 45, 95, true, true, ARRAY['Berkley', 'UWM'], 'Wellness'),
    ('Physical Therapy', 'Rehabilitation and exercise therapy', 45, 110, true, true, ARRAY['Birmingham', 'Berkley', 'UWM'], 'Therapy'),
    ('Nutritional Counseling', 'Personalized nutrition planning', 60, 125, true, true, ARRAY['Birmingham', 'Berkley'], 'Wellness')
) AS v(name, description, duration, price, is_active, allow_online_booking, locations, category)
WHERE NOT EXISTS (SELECT 1 FROM services LIMIT 1);

-- Insert some sample add-ons if none exist
INSERT INTO service_add_ons (service_id, name, price, is_active, sort_order)
SELECT s.id, a.name, a.price, true, a.sort_order
FROM services s
CROSS JOIN (VALUES
    ('Cupping Therapy', 30, 1),
    ('Hot Stone Treatment', 25, 2),
    ('Essential Oils', 15, 3),
    ('Extended Session (+15 min)', 35, 4)
) AS a(name, price, sort_order)
WHERE s.name = 'Massage Therapy'
AND NOT EXISTS (SELECT 1 FROM service_add_ons WHERE service_id = s.id);

-- Refresh schema cache
NOTIFY pgrst, 'reload schema';