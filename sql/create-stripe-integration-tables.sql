-- Be Well LifeStyle Centers - Stripe Integration Database Tables
-- Creates tables to support product/service Stripe integration

-- Table to track Stripe payments
CREATE TABLE IF NOT EXISTS stripe_payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    stripe_payment_id TEXT UNIQUE NOT NULL,
    amount_cents INTEGER NOT NULL,
    currency TEXT DEFAULT 'usd',
    status TEXT NOT NULL, -- succeeded, failed, pending
    customer_email TEXT,
    metadata JSONB DEFAULT '{}',
    failure_reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table to track service bookings
CREATE TABLE IF NOT EXISTS service_bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_id UUID REFERENCES services(id),
    customer_email TEXT NOT NULL,
    customer_name TEXT,
    amount_paid INTEGER NOT NULL,
    stripe_payment_id TEXT REFERENCES stripe_payments(stripe_payment_id),
    booking_status TEXT DEFAULT 'pending', -- pending, confirmed, completed, cancelled
    appointment_date TIMESTAMP WITH TIME ZONE,
    location TEXT, -- birmingham, berkley, uwm
    notes TEXT,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Extend products table with additional Stripe fields (if not already exists)
DO $$
BEGIN
    -- Add stripe_product_id if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                  WHERE table_name = 'products' AND column_name = 'stripe_product_id') THEN
        ALTER TABLE products ADD COLUMN stripe_product_id TEXT;
    END IF;
    
    -- Add stripe_price_id if it doesn't exist (should already exist)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                  WHERE table_name = 'products' AND column_name = 'stripe_price_id') THEN
        ALTER TABLE products ADD COLUMN stripe_price_id TEXT;
    END IF;
    
    -- Add stripe_member_price_id if it doesn't exist (should already exist)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                  WHERE table_name = 'products' AND column_name = 'stripe_member_price_id') THEN
        ALTER TABLE products ADD COLUMN stripe_member_price_id TEXT;
    END IF;
END
$$;

-- Extend services table with additional Stripe fields (if not already exists)
DO $$
BEGIN
    -- Add stripe_product_id if it doesn't exist
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                  WHERE table_name = 'services' AND column_name = 'stripe_product_id') THEN
        ALTER TABLE services ADD COLUMN stripe_product_id TEXT;
    END IF;
    
    -- Add stripe_price_id if it doesn't exist (should already exist)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                  WHERE table_name = 'services' AND column_name = 'stripe_price_id') THEN
        ALTER TABLE services ADD COLUMN stripe_price_id TEXT;
    END IF;
END
$$;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_stripe_payments_payment_id ON stripe_payments(stripe_payment_id);
CREATE INDEX IF NOT EXISTS idx_stripe_payments_customer_email ON stripe_payments(customer_email);
CREATE INDEX IF NOT EXISTS idx_stripe_payments_status ON stripe_payments(status);
CREATE INDEX IF NOT EXISTS idx_stripe_payments_created_at ON stripe_payments(created_at);

CREATE INDEX IF NOT EXISTS idx_service_bookings_service_id ON service_bookings(service_id);
CREATE INDEX IF NOT EXISTS idx_service_bookings_customer_email ON service_bookings(customer_email);
CREATE INDEX IF NOT EXISTS idx_service_bookings_status ON service_bookings(booking_status);
CREATE INDEX IF NOT EXISTS idx_service_bookings_appointment_date ON service_bookings(appointment_date);
CREATE INDEX IF NOT EXISTS idx_service_bookings_location ON service_bookings(location);

CREATE INDEX IF NOT EXISTS idx_products_stripe_product_id ON products(stripe_product_id);
CREATE INDEX IF NOT EXISTS idx_products_stripe_price_id ON products(stripe_price_id);
CREATE INDEX IF NOT EXISTS idx_services_stripe_product_id ON services(stripe_product_id);
CREATE INDEX IF NOT EXISTS idx_services_stripe_price_id ON services(stripe_price_id);

-- Enable Row Level Security
ALTER TABLE stripe_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_bookings ENABLE ROW LEVEL SECURITY;

-- RLS Policies for stripe_payments
CREATE POLICY "Staff can view all payments" ON stripe_payments
    FOR SELECT USING (
        auth.jwt() ->> 'email' IN (
            SELECT email FROM staff_accounts WHERE role IN ('admin', 'manager', 'staff')
        )
    );

CREATE POLICY "System can insert payments" ON stripe_payments
    FOR INSERT WITH CHECK (true); -- Allow webhook inserts

-- RLS Policies for service_bookings
CREATE POLICY "Staff can view all bookings" ON service_bookings
    FOR SELECT USING (
        auth.jwt() ->> 'email' IN (
            SELECT email FROM staff_accounts WHERE role IN ('admin', 'manager', 'staff')
        )
    );

CREATE POLICY "Staff can update bookings" ON service_bookings
    FOR UPDATE USING (
        auth.jwt() ->> 'email' IN (
            SELECT email FROM staff_accounts WHERE role IN ('admin', 'manager', 'staff')
        )
    );

CREATE POLICY "System can insert bookings" ON service_bookings
    FOR INSERT WITH CHECK (true); -- Allow webhook inserts

-- Update trigger for updated_at columns
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Add triggers if they don't exist
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.triggers 
                  WHERE trigger_name = 'update_stripe_payments_updated_at') THEN
        CREATE TRIGGER update_stripe_payments_updated_at 
        BEFORE UPDATE ON stripe_payments
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.triggers 
                  WHERE trigger_name = 'update_service_bookings_updated_at') THEN
        CREATE TRIGGER update_service_bookings_updated_at 
        BEFORE UPDATE ON service_bookings
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END
$$;

-- Insert some sample data for testing (only if tables are empty)
INSERT INTO stripe_payments (stripe_payment_id, amount_cents, currency, status, customer_email, metadata)
SELECT 'pi_test_sample_payment', 2500, 'usd', 'succeeded', 'test@bewelllifestylecenters.com', '{"test": true}'::jsonb
WHERE NOT EXISTS (SELECT 1 FROM stripe_payments);

-- Success message
DO $$
BEGIN
    RAISE NOTICE 'Stripe integration tables created successfully!';
    RAISE NOTICE 'Tables created: stripe_payments, service_bookings';
    RAISE NOTICE 'Extended: products and services tables with Stripe fields';
    RAISE NOTICE 'Indexes and RLS policies applied';
END
$$;