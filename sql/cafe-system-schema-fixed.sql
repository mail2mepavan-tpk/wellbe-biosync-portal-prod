-- Cafe System Database Schema (FIXED VERSION)
-- Version 1.0.1 - Syntax Error Fixed
-- Date: 2025-10-30
-- Purpose: Complete cafe/food ordering system to replace Square

-- Drop existing tables if needed (for clean install)
DROP TABLE IF EXISTS cafe_order_item_mods CASCADE;
DROP TABLE IF EXISTS cafe_order_items CASCADE;
DROP TABLE IF EXISTS cafe_orders CASCADE;
DROP TABLE IF EXISTS cafe_item_modifiers CASCADE;
DROP TABLE IF EXISTS cafe_modifiers CASCADE;
DROP TABLE IF EXISTS cafe_item_locations CASCADE;
DROP TABLE IF EXISTS cafe_item_category_map CASCADE;
DROP TABLE IF EXISTS cafe_items CASCADE;
DROP TABLE IF EXISTS cafe_categories CASCADE;
DROP TABLE IF EXISTS cafe_locations CASCADE;
DROP TABLE IF EXISTS cafe_audit CASCADE;

-- 1. Cafe Locations
CREATE TABLE cafe_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Seed the three locations
INSERT INTO cafe_locations (code, name) VALUES
    ('BIRMINGHAM', 'Birmingham'),
    ('BERKLEY', 'Berkley'),
    ('UWM', 'UWM Campus');

-- 2. Categories
CREATE TABLE cafe_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    sort_index INTEGER DEFAULT 0,
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    image_url TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 3. Items
CREATE TABLE cafe_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sku TEXT UNIQUE,
    name TEXT NOT NULL,
    description TEXT,
    base_image_url TEXT,
    reporting_category TEXT,
    default_tax_rate NUMERIC(5,4),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 4. Item-Category Mapping
CREATE TABLE cafe_item_category_map (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_id UUID NOT NULL REFERENCES cafe_items(id) ON DELETE CASCADE,
    category_id UUID NOT NULL REFERENCES cafe_categories(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(item_id, category_id)
);

-- 5. Item Locations (per-location pricing) - CRITICAL FOR LOCATION CONTROL
CREATE TABLE cafe_item_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_id UUID NOT NULL REFERENCES cafe_items(id) ON DELETE CASCADE,
    location_id UUID NOT NULL REFERENCES cafe_locations(id) ON DELETE CASCADE,
    price_cents INTEGER NOT NULL,
    is_available BOOLEAN DEFAULT true,
    stock_on_hand INTEGER,
    sold_out BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(item_id, location_id)
);

-- 6. Modifiers (add-ons)
CREATE TABLE cafe_modifiers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    group_name TEXT,
    price_delta_cents INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 7. Item-Modifier Mapping
CREATE TABLE cafe_item_modifiers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    item_id UUID NOT NULL REFERENCES cafe_items(id) ON DELETE CASCADE,
    modifier_id UUID NOT NULL REFERENCES cafe_modifiers(id) ON DELETE CASCADE,
    required BOOLEAN DEFAULT false,
    min_select INTEGER DEFAULT 0,
    max_select INTEGER DEFAULT 10,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(item_id, modifier_id)
);

-- 8. Orders
CREATE TABLE cafe_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number TEXT UNIQUE NOT NULL,
    location_id UUID NOT NULL REFERENCES cafe_locations(id),
    channel TEXT CHECK (channel IN ('pos', 'kiosk', 'web')),
    customer_name TEXT,
    customer_phone TEXT,
    customer_info JSONB,
    notes TEXT,
    subtotal_cents INTEGER NOT NULL,
    tax_cents INTEGER NOT NULL,
    total_cents INTEGER NOT NULL,
    status TEXT CHECK (status IN ('placed', 'in_prep', 'ready', 'completed', 'void')) DEFAULT 'placed',
    payment_status TEXT CHECK (payment_status IN ('unpaid', 'authorized', 'paid', 'refunded')) DEFAULT 'unpaid',
    payment_intent_id TEXT,
    stripe_payment_id TEXT,
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 9. Order Items
CREATE TABLE cafe_order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID NOT NULL REFERENCES cafe_orders(id) ON DELETE CASCADE,
    item_id UUID NOT NULL REFERENCES cafe_items(id),
    item_name_snapshot TEXT NOT NULL,
    unit_price_cents INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    line_subtotal_cents INTEGER NOT NULL,
    line_total_cents INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 10. Order Item Modifiers
CREATE TABLE cafe_order_item_mods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_item_id UUID NOT NULL REFERENCES cafe_order_items(id) ON DELETE CASCADE,
    modifier_id UUID NOT NULL REFERENCES cafe_modifiers(id),
    modifier_name_snapshot TEXT NOT NULL,
    price_delta_cents INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- 11. Audit Log
CREATE TABLE cafe_audit (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_info TEXT,
    route TEXT,
    payload_hash TEXT,
    action TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for performance
CREATE INDEX idx_cafe_items_name ON cafe_items(name);
CREATE INDEX idx_cafe_items_sku ON cafe_items(sku) WHERE sku IS NOT NULL;
CREATE INDEX idx_cafe_item_locations_item ON cafe_item_locations(item_id);
CREATE INDEX idx_cafe_item_locations_location ON cafe_item_locations(location_id);
CREATE INDEX idx_cafe_orders_number ON cafe_orders(order_number);
CREATE INDEX idx_cafe_orders_location ON cafe_orders(location_id);
CREATE INDEX idx_cafe_orders_status ON cafe_orders(status);
CREATE INDEX idx_cafe_orders_created ON cafe_orders(created_at);
CREATE INDEX idx_cafe_orders_payment_status ON cafe_orders(payment_status);
CREATE INDEX idx_cafe_orders_payment_intent_id ON cafe_orders(payment_intent_id);
CREATE INDEX idx_cafe_order_items_order ON cafe_order_items(order_id);

-- Update triggers for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_cafe_locations_updated_at BEFORE UPDATE ON cafe_locations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_cafe_categories_updated_at BEFORE UPDATE ON cafe_categories
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_cafe_items_updated_at BEFORE UPDATE ON cafe_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_cafe_item_locations_updated_at BEFORE UPDATE ON cafe_item_locations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_cafe_modifiers_updated_at BEFORE UPDATE ON cafe_modifiers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_cafe_orders_updated_at BEFORE UPDATE ON cafe_orders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Grant permissions
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO postgres;

-- Success message
DO $$
BEGIN
    RAISE NOTICE 'Café database schema deployed successfully!';
    RAISE NOTICE 'Tables created: 11 core tables + indexes + triggers';
    RAISE NOTICE 'Location control: cafe_item_locations ensures items stay where assigned';
    RAISE NOTICE 'Ready for item upload with location-specific availability';
END $$;