-- Enhanced Services Configuration for Booking System
-- This adds all the booking rules and configurations needed

-- Step 1: Enhance the services table with booking-specific fields
ALTER TABLE services 
ADD COLUMN IF NOT EXISTS booking_notice_hours INTEGER DEFAULT 2,
ADD COLUMN IF NOT EXISTS cancellation_notice_hours INTEGER DEFAULT 24,
ADD COLUMN IF NOT EXISTS buffer_before_minutes INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS buffer_after_minutes INTEGER DEFAULT 15,
ADD COLUMN IF NOT EXISTS max_daily_bookings INTEGER,
ADD COLUMN IF NOT EXISTS max_advance_days INTEGER DEFAULT 90,
ADD COLUMN IF NOT EXISTS requires_deposit BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS deposit_amount DECIMAL(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS deposit_type VARCHAR(20) DEFAULT 'fixed', -- 'fixed' or 'percentage'
ADD COLUMN IF NOT EXISTS allow_online_booking BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS require_approval BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS member_price DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS locations TEXT[] DEFAULT ARRAY['Birmingham', 'Berkley', 'UWM'];

-- Step 2: Create service_locations table for location-specific settings
CREATE TABLE IF NOT EXISTS service_locations (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    service_id INTEGER NOT NULL REFERENCES services(id) ON DELETE CASCADE,
    location VARCHAR(100) NOT NULL,
    is_available BOOLEAN DEFAULT true,
    price_override DECIMAL(10,2),
    member_price_override DECIMAL(10,2),
    capacity_per_hour INTEGER DEFAULT 1,
    custom_hours JSONB, -- For services with different hours than business hours
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(service_id, location)
);

-- Step 3: Create service_add_ons table
CREATE TABLE IF NOT EXISTS service_add_ons (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    service_id INTEGER NOT NULL REFERENCES services(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    duration_minutes INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Step 4: Create service_packages table
CREATE TABLE IF NOT EXISTS service_packages (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10,2) NOT NULL,
    value DECIMAL(10,2) NOT NULL, -- Total value if bought separately
    valid_days INTEGER DEFAULT 30,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Step 5: Create service_package_items table
CREATE TABLE IF NOT EXISTS service_package_items (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    package_id UUID NOT NULL REFERENCES service_packages(id) ON DELETE CASCADE,
    service_id INTEGER NOT NULL REFERENCES services(id),
    quantity INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Step 6: Create membership_tiers table
CREATE TABLE IF NOT EXISTS membership_tiers (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    monthly_price DECIMAL(10,2) NOT NULL,
    annual_price DECIMAL(10,2),
    benefits JSONB DEFAULT '[]',
    discount_percentage DECIMAL(5,2) DEFAULT 0,
    priority_booking BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Step 7: Create patient_memberships table
CREATE TABLE IF NOT EXISTS patient_memberships (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    patient_id UUID NOT NULL,
    membership_tier_id UUID NOT NULL REFERENCES membership_tiers(id),
    start_date DATE NOT NULL,
    end_date DATE,
    status VARCHAR(50) DEFAULT 'active', -- active, paused, cancelled, expired
    auto_renew BOOLEAN DEFAULT true,
    payment_method VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Step 8: Create booking_rules table for complex rules
CREATE TABLE IF NOT EXISTS booking_rules (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    rule_type VARCHAR(50) NOT NULL, -- 'blackout', 'capacity', 'restriction'
    applies_to VARCHAR(50) NOT NULL, -- 'service', 'staff', 'location', 'all'
    entity_id VARCHAR(255), -- ID of service/staff/location
    rule_data JSONB NOT NULL, -- Flexible rule configuration
    priority INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Step 9: Add sample data for Birmingham location
INSERT INTO membership_tiers (name, description, monthly_price, annual_price, benefits, discount_percentage, priority_booking) VALUES
('Wellness Basic', 'Access to member pricing and priority booking', 49.00, 490.00, 
 '["10% discount on all services", "Priority booking", "Monthly wellness newsletter"]'::jsonb, 10, true),
('Wellness Plus', 'Enhanced wellness membership with extra benefits', 99.00, 990.00,
 '["20% discount on all services", "1 free massage per month", "Priority booking", "Guest passes"]'::jsonb, 20, true),
('Wellness Premium', 'All-inclusive premium wellness experience', 199.00, 1990.00,
 '["30% discount on all services", "2 free services per month", "VIP priority booking", "Unlimited guest passes"]'::jsonb, 30, true);

-- Step 10: Update services with Birmingham-specific booking rules
UPDATE services 
SET 
    booking_notice_hours = CASE 
        WHEN name LIKE '%Massage%' THEN 4
        WHEN name LIKE '%IV%' THEN 2
        ELSE 2
    END,
    cancellation_notice_hours = 24,
    buffer_after_minutes = CASE
        WHEN name LIKE '%Massage%' THEN 15
        WHEN name LIKE '%IV%' THEN 10
        ELSE 5
    END,
    requires_deposit = CASE
        WHEN name LIKE '%90%min%' OR price > 100 THEN true
        ELSE false
    END,
    deposit_amount = CASE
        WHEN name LIKE '%90%min%' THEN 50
        WHEN price > 150 THEN 50
        ELSE 0
    END,
    locations = ARRAY['Birmingham'] -- Start with Birmingham only
WHERE is_active = true;

-- Step 11: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_service_locations_service ON service_locations(service_id);
CREATE INDEX IF NOT EXISTS idx_service_locations_location ON service_locations(location);
CREATE INDEX IF NOT EXISTS idx_service_add_ons_service ON service_add_ons(service_id);
CREATE INDEX IF NOT EXISTS idx_service_package_items_package ON service_package_items(package_id);
CREATE INDEX IF NOT EXISTS idx_patient_memberships_patient ON patient_memberships(patient_id);
CREATE INDEX IF NOT EXISTS idx_patient_memberships_status ON patient_memberships(status);
CREATE INDEX IF NOT EXISTS idx_booking_rules_type ON booking_rules(rule_type);
CREATE INDEX IF NOT EXISTS idx_booking_rules_applies_to ON booking_rules(applies_to);

-- Step 12: Create function to check service availability
CREATE OR REPLACE FUNCTION check_service_availability(
    p_service_id INTEGER,
    p_location VARCHAR,
    p_datetime TIMESTAMP WITH TIME ZONE,
    p_duration_minutes INTEGER,
    p_staff_id UUID DEFAULT NULL
)
RETURNS TABLE (
    is_available BOOLEAN,
    reason TEXT,
    available_staff UUID[]
) AS $$
DECLARE
    v_day_of_week INTEGER;
    v_time TIME;
    v_business_open BOOLEAN;
    v_staff_available UUID[];
BEGIN
    -- Get day of week and time
    v_day_of_week := EXTRACT(DOW FROM p_datetime);
    v_time := p_datetime::TIME;
    
    -- Check if business is open
    SELECT EXISTS (
        SELECT 1 FROM business_hours
        WHERE location = p_location
        AND day_of_week = v_day_of_week
        AND is_closed = false
        AND v_time >= open_time
        AND v_time + (p_duration_minutes || ' minutes')::INTERVAL <= close_time
    ) INTO v_business_open;
    
    IF NOT v_business_open THEN
        RETURN QUERY SELECT false, 'Business is closed at this time', NULL::UUID[];
        RETURN;
    END IF;
    
    -- Get available staff for this service at this time
    WITH available_staff AS (
        SELECT DISTINCT sm.id
        FROM staff_members sm
        JOIN staff_availability sa ON sm.id = sa.staff_member_id
        WHERE sm.is_active = true
        AND p_location = ANY(sm.locations)
        AND sm.services::jsonb @> to_jsonb(p_service_id)
        AND sa.location = p_location
        AND sa.day_of_week = v_day_of_week
        AND sa.is_available = true
        AND v_time >= sa.start_time
        AND v_time + (p_duration_minutes || ' minutes')::INTERVAL <= sa.end_time
        AND NOT EXISTS (
            -- Check for time off
            SELECT 1 FROM staff_time_off sto
            WHERE sto.staff_member_id = sm.id
            AND sto.is_approved = true
            AND p_datetime::DATE BETWEEN sto.start_date AND sto.end_date
        )
        AND NOT EXISTS (
            -- Check for conflicting appointments
            SELECT 1 FROM appointments a
            WHERE a.staff_member_id = sm.id
            AND a.status NOT IN ('cancelled', 'no_show')
            AND tstzrange(a.start_time, a.end_time) && 
                tstzrange(p_datetime, p_datetime + (p_duration_minutes || ' minutes')::INTERVAL)
        )
    )
    SELECT array_agg(id) INTO v_staff_available FROM available_staff;
    
    IF v_staff_available IS NULL OR array_length(v_staff_available, 1) = 0 THEN
        RETURN QUERY SELECT false, 'No staff available at this time', NULL::UUID[];
    ELSE
        RETURN QUERY SELECT true, 'Available', v_staff_available;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Step 13: Grant permissions
GRANT ALL ON service_locations TO authenticated;
GRANT ALL ON service_add_ons TO authenticated;
GRANT ALL ON service_packages TO authenticated;
GRANT ALL ON service_package_items TO authenticated;
GRANT ALL ON membership_tiers TO authenticated;
GRANT ALL ON patient_memberships TO authenticated;
GRANT ALL ON booking_rules TO authenticated;
GRANT EXECUTE ON FUNCTION check_service_availability TO authenticated;

-- Done! Services are now enhanced with full booking capabilities