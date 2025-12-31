-- Setup services table for booking database (vzjqxoqxbiccpnkztqoi)
-- This creates the services table that the front-desk-booking.html page expects

-- Create services table if it doesn't exist
CREATE TABLE IF NOT EXISTS services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    duration_minutes INTEGER DEFAULT 60,
    base_price DECIMAL(10,2),
    category TEXT NOT NULL CHECK (category IN (
        'Chiropractic', 'Massage', 'IV Therapy', 'Colon Hydrotherapy',
        'Cupping', 'Dry Needling', 'Peptides', 'Injections', 'Lab Testing',
        'Consultation', 'Total Transformation'
    )),
    is_active BOOLEAN DEFAULT true,
    allow_online_booking BOOLEAN DEFAULT true,
    requires_consultation BOOLEAN DEFAULT false,
    locations TEXT[] DEFAULT '{"Birmingham", "Berkley", "UWM"}',
    practitioner_required BOOLEAN DEFAULT true,
    preparation_notes TEXT,
    contraindications TEXT[],
    display_order INTEGER DEFAULT 0,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Enable RLS
ALTER TABLE services ENABLE ROW LEVEL SECURITY;

-- Create policy for public read access
CREATE POLICY "Enable read access for all users" ON services
    FOR SELECT USING (true);

-- Create policy for authenticated users to manage
CREATE POLICY "Enable all access for authenticated users" ON services
    FOR ALL USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_services_active ON services(is_active);
CREATE INDEX IF NOT EXISTS idx_services_category ON services(category);
CREATE INDEX IF NOT EXISTS idx_services_display_order ON services(display_order);

-- Insert sample services if table is empty
INSERT INTO services (name, description, category, duration_minutes, base_price, display_order)
SELECT * FROM (VALUES
    ('Chiropractic Adjustment', 'Professional spinal adjustment and alignment', 'Chiropractic', 30, 85.00, 1),
    ('Therapeutic Massage (60 min)', 'Full body therapeutic massage', 'Massage', 60, 95.00, 2),
    ('Therapeutic Massage (90 min)', 'Extended full body therapeutic massage', 'Massage', 90, 135.00, 3),
    ('IV Vitamin Therapy', 'Intravenous vitamin and nutrient infusion', 'IV Therapy', 60, 120.00, 4),
    ('NAD+ IV Therapy', 'NAD+ anti-aging IV treatment', 'IV Therapy', 120, 250.00, 5),
    ('Colon Hydrotherapy', 'Gentle colon cleansing therapy', 'Colon Hydrotherapy', 45, 85.00, 6),
    ('Cupping Therapy', 'Traditional cupping for pain relief', 'Cupping', 30, 65.00, 7),
    ('Dry Needling', 'Trigger point dry needling therapy', 'Dry Needling', 30, 75.00, 8),
    ('Vitamin B12 Injection', 'Energy boosting B12 shot', 'Injections', 15, 35.00, 9),
    ('Consultation', 'Health consultation and assessment', 'Consultation', 30, 65.00, 10),
    ('BioSync Consultation', 'AI-powered health analysis consultation', 'Consultation', 60, 150.00, 11),
    ('Total Transformation Program', '12-week comprehensive health program', 'Total Transformation', 60, 2500.00, 12)
) AS v(name, description, category, duration_minutes, base_price, display_order)
WHERE NOT EXISTS (SELECT 1 FROM services LIMIT 1);

-- Create or update the updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger if it doesn't exist
DROP TRIGGER IF EXISTS update_services_updated_at ON services;
CREATE TRIGGER update_services_updated_at
    BEFORE UPDATE ON services
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Verify the table was created
SELECT 
    'Services table created successfully' as status,
    COUNT(*) as record_count
FROM services;