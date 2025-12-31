-- Fix Services Table Permissions for Public Access
-- This script enables public read access to services for the booking system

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

-- If the allow_online_booking column doesn't exist, add it
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'services' 
        AND column_name = 'allow_online_booking'
    ) THEN
        ALTER TABLE services 
        ADD COLUMN allow_online_booking BOOLEAN DEFAULT true;
    END IF;
END $$;

-- If the sort_order column doesn't exist, add it
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'services' 
        AND column_name = 'sort_order'
    ) THEN
        ALTER TABLE services 
        ADD COLUMN sort_order INTEGER DEFAULT 0;
    END IF;
END $$;

-- Update all existing services to allow online booking by default
UPDATE services 
SET allow_online_booking = true 
WHERE allow_online_booking IS NULL;

-- Create an index for better query performance
CREATE INDEX IF NOT EXISTS idx_services_active_booking 
ON services(is_active, allow_online_booking);