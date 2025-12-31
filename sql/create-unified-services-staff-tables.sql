-- Create Unified Services & Staff Tables for Be Well LifeStyle Centers
-- Run this in Supabase SQL Editor to create the required tables

-- 1. Create services table with variations support
CREATE TABLE IF NOT EXISTS services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    category TEXT NOT NULL,
    description TEXT,
    variations JSONB DEFAULT '[]'::jsonb, -- Array of {name, duration, price} objects
    assigned_staff JSONB DEFAULT '[]'::jsonb, -- Array of staff IDs
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Create staff table with service assignments
CREATE TABLE IF NOT EXISTS staff (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    title TEXT,
    email TEXT,
    phone TEXT,
    specialization TEXT,
    assigned_services JSONB DEFAULT '[]'::jsonb, -- Array of service IDs
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_services_category ON services(category);
CREATE INDEX IF NOT EXISTS idx_services_name ON services(name);
CREATE INDEX IF NOT EXISTS idx_staff_specialization ON staff(specialization);
CREATE INDEX IF NOT EXISTS idx_staff_name ON staff(name);

-- 4. Enable Row Level Security (RLS)
ALTER TABLE services ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff ENABLE ROW LEVEL SECURITY;

-- 5. Create RLS policies (allow all operations for now)
CREATE POLICY "Allow all operations on services" ON services
FOR ALL USING (true);

CREATE POLICY "Allow all operations on staff" ON staff
FOR ALL USING (true);

-- 6. Tables created and ready for use
-- Use the unified services & staff manager to add your services and staff

-- 7. Update appointments table to support service variations (if it exists)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'appointments') THEN
        -- Add service variation column if it doesn't exist
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'appointments' AND column_name = 'service_variation') THEN
            ALTER TABLE appointments ADD COLUMN service_variation JSONB;
        END IF;
        
        -- Add assigned staff column if it doesn't exist
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'appointments' AND column_name = 'assigned_staff_id') THEN
            ALTER TABLE appointments ADD COLUMN assigned_staff_id UUID REFERENCES staff(id);
        END IF;
    END IF;
END $$;

-- 8. Create a view for easier querying of services with staff names
CREATE OR REPLACE VIEW services_with_staff AS
SELECT 
    s.id,
    s.name,
    s.category,
    s.description,
    s.variations,
    s.assigned_staff,
    s.created_at,
    s.updated_at,
    COALESCE(
        (
            SELECT jsonb_agg(
                jsonb_build_object(
                    'id', st.id,
                    'name', st.name,
                    'title', st.title,
                    'specialization', st.specialization
                )
            )
            FROM staff st
            WHERE st.id::text = ANY(
                SELECT jsonb_array_elements_text(s.assigned_staff)
            )
        ),
        '[]'::jsonb
    ) AS staff_details
FROM services s;

-- 9. Create a view for easier querying of staff with service names
CREATE OR REPLACE VIEW staff_with_services AS
SELECT 
    st.id,
    st.name,
    st.title,
    st.email,
    st.phone,
    st.specialization,
    st.assigned_services,
    st.created_at,
    st.updated_at,
    COALESCE(
        (
            SELECT jsonb_agg(
                jsonb_build_object(
                    'id', s.id,
                    'name', s.name,
                    'category', s.category
                )
            )
            FROM services s
            WHERE s.id::text = ANY(
                SELECT jsonb_array_elements_text(st.assigned_services)
            )
        ),
        '[]'::jsonb
    ) AS service_details
FROM staff st;

-- Success message
SELECT 'Unified Services & Staff tables created successfully!' as result;