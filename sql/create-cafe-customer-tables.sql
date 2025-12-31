-- Café Customer Ordering System Database Schema
-- Phase 2: Customer-facing interfaces and order management

-- 1. Café Orders Table
-- Stores all customer orders from kiosk, mobile, and online interfaces
CREATE TABLE IF NOT EXISTS cafe_orders (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    order_number TEXT UNIQUE NOT NULL,
    payment_intent_id TEXT UNIQUE,
    customer_type TEXT NOT NULL DEFAULT 'kiosk', -- 'kiosk', 'mobile', 'online', 'phone'
    location TEXT NOT NULL DEFAULT 'cafe', -- 'birmingham', 'berkley', 'uwm', 'cafe'
    
    -- Order Details
    items JSONB NOT NULL DEFAULT '[]',
    subtotal_cents INTEGER NOT NULL DEFAULT 0,
    tax_cents INTEGER NOT NULL DEFAULT 0,
    total_cents INTEGER NOT NULL DEFAULT 0,
    
    -- Order Status and Timing
    status TEXT NOT NULL DEFAULT 'pending', -- 'pending', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled'
    order_time TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    estimated_ready_time TIMESTAMPTZ,
    actual_ready_time TIMESTAMPTZ,
    pickup_time TIMESTAMPTZ,
    
    -- Customer Information (optional for kiosk orders)
    customer_id UUID REFERENCES customers(id),
    customer_info JSONB DEFAULT '{}', -- name, email, phone for guest orders
    
    -- Additional Details
    special_instructions TEXT,
    payment_method TEXT DEFAULT 'card', -- 'card', 'apple_pay', 'google_pay', 'cash', 'account'
    tip_cents INTEGER DEFAULT 0,
    
    -- Staff and Processing
    prepared_by TEXT,
    notes TEXT, -- Staff notes
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Customers Table
-- For registered customers with accounts and loyalty
CREATE TABLE IF NOT EXISTS customers (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    
    -- Basic Information
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    phone TEXT,
    date_of_birth DATE,
    
    -- Address Information
    address_line_1 TEXT,
    address_line_2 TEXT,
    city TEXT,
    state TEXT,
    zip_code TEXT,
    
    -- Account Details
    account_status TEXT DEFAULT 'active', -- 'active', 'inactive', 'suspended'
    email_verified BOOLEAN DEFAULT FALSE,
    phone_verified BOOLEAN DEFAULT FALSE,
    
    -- Preferences
    dietary_restrictions TEXT[], -- array of restrictions
    favorite_items JSONB DEFAULT '[]', -- array of favorite menu item IDs
    communication_preferences JSONB DEFAULT '{}', -- email, sms, push notifications
    
    -- Loyalty Program
    loyalty_points INTEGER DEFAULT 0,
    loyalty_tier TEXT DEFAULT 'bronze', -- 'bronze', 'silver', 'gold', 'platinum'
    total_lifetime_spent_cents INTEGER DEFAULT 0,
    visit_count INTEGER DEFAULT 0,
    
    -- Payment Methods
    default_payment_method_id TEXT, -- Stripe customer payment method ID
    stripe_customer_id TEXT UNIQUE,
    
    -- Marketing
    marketing_opt_in BOOLEAN DEFAULT TRUE,
    referral_code TEXT UNIQUE,
    referred_by UUID REFERENCES customers(id),
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    last_login_at TIMESTAMPTZ,
    last_order_at TIMESTAMPTZ
);

-- 3. Customer Sessions Table
-- For temporary sessions (guest orders, kiosk sessions)
CREATE TABLE IF NOT EXISTS customer_sessions (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    session_token TEXT UNIQUE NOT NULL,
    customer_id UUID REFERENCES customers(id), -- NULL for guest sessions
    
    -- Session Details
    session_type TEXT NOT NULL, -- 'kiosk', 'mobile', 'web', 'guest'
    location TEXT, -- physical location for kiosk sessions
    device_info JSONB DEFAULT '{}', -- user agent, IP, device details
    
    -- Session Data
    cart_data JSONB DEFAULT '{}', -- current cart contents
    preferences JSONB DEFAULT '{}', -- session preferences
    
    -- Status and Timing
    status TEXT DEFAULT 'active', -- 'active', 'expired', 'completed'
    expires_at TIMESTAMPTZ NOT NULL,
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Customer Favorites Table
-- Track customer favorite items and customizations
CREATE TABLE IF NOT EXISTS customer_favorites (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    customer_id UUID REFERENCES customers(id) NOT NULL,
    
    -- Item Details
    menu_item_id TEXT NOT NULL, -- from cafe menu data
    item_name TEXT NOT NULL,
    customizations JSONB DEFAULT '{}', -- selected modifiers
    
    -- Metadata
    favorite_name TEXT, -- customer's custom name for this favorite
    order_count INTEGER DEFAULT 0, -- how many times they've ordered this
    last_ordered_at TIMESTAMPTZ,
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(customer_id, menu_item_id, customizations)
);

-- 5. Loyalty Transactions Table
-- Track points earned and redeemed
CREATE TABLE IF NOT EXISTS loyalty_transactions (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    customer_id UUID REFERENCES customers(id) NOT NULL,
    order_id UUID REFERENCES cafe_orders(id),
    
    -- Transaction Details
    transaction_type TEXT NOT NULL, -- 'earned', 'redeemed', 'adjustment', 'expired'
    points_amount INTEGER NOT NULL, -- positive for earned, negative for redeemed
    description TEXT NOT NULL,
    
    -- Related Data
    related_order_total_cents INTEGER, -- for earned points
    reward_redeemed TEXT, -- description of what was redeemed
    
    -- Staff and Processing
    processed_by TEXT, -- staff member who processed manual adjustments
    notes TEXT,
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Order Feedback Table
-- Customer feedback and ratings
CREATE TABLE IF NOT EXISTS order_feedback (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    order_id UUID REFERENCES cafe_orders(id) NOT NULL,
    customer_id UUID REFERENCES customers(id),
    
    -- Ratings (1-5 scale)
    overall_rating INTEGER CHECK (overall_rating >= 1 AND overall_rating <= 5),
    food_quality_rating INTEGER CHECK (food_quality_rating >= 1 AND food_quality_rating <= 5),
    service_rating INTEGER CHECK (service_rating >= 1 AND service_rating <= 5),
    speed_rating INTEGER CHECK (speed_rating >= 1 AND speed_rating <= 5),
    
    -- Comments
    comments TEXT,
    improvement_suggestions TEXT,
    
    -- Metadata
    submitted_via TEXT DEFAULT 'web', -- 'web', 'mobile', 'email', 'kiosk'
    staff_responded BOOLEAN DEFAULT FALSE,
    staff_response TEXT,
    staff_response_at TIMESTAMPTZ,
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Kitchen Display Orders Table
-- Integration with kitchen display system
CREATE TABLE IF NOT EXISTS kitchen_display_orders (
    id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
    order_id UUID REFERENCES cafe_orders(id) NOT NULL,
    
    -- Display Information
    display_order INTEGER, -- order on kitchen display
    priority TEXT DEFAULT 'normal', -- 'low', 'normal', 'high', 'urgent'
    station TEXT, -- 'drinks', 'food', 'both'
    
    -- Status Tracking
    kitchen_status TEXT DEFAULT 'new', -- 'new', 'acknowledged', 'preparing', 'ready'
    acknowledged_at TIMESTAMPTZ,
    preparation_started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    
    -- Staff Information
    acknowledged_by TEXT,
    prepared_by TEXT,
    
    -- Special Handling
    special_requests TEXT,
    allergy_alerts TEXT[],
    rush_order BOOLEAN DEFAULT FALSE,
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for Performance
CREATE INDEX IF NOT EXISTS idx_cafe_orders_order_number ON cafe_orders(order_number);
CREATE INDEX IF NOT EXISTS idx_cafe_orders_payment_intent ON cafe_orders(payment_intent_id);
CREATE INDEX IF NOT EXISTS idx_cafe_orders_customer_id ON cafe_orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_cafe_orders_status ON cafe_orders(status);
CREATE INDEX IF NOT EXISTS idx_cafe_orders_location ON cafe_orders(location);
CREATE INDEX IF NOT EXISTS idx_cafe_orders_order_time ON cafe_orders(order_time);
CREATE INDEX IF NOT EXISTS idx_cafe_orders_estimated_ready ON cafe_orders(estimated_ready_time);

CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email);
CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);
CREATE INDEX IF NOT EXISTS idx_customers_stripe_customer ON customers(stripe_customer_id);
CREATE INDEX IF NOT EXISTS idx_customers_loyalty_tier ON customers(loyalty_tier);
CREATE INDEX IF NOT EXISTS idx_customers_referral_code ON customers(referral_code);

CREATE INDEX IF NOT EXISTS idx_customer_sessions_token ON customer_sessions(session_token);
CREATE INDEX IF NOT EXISTS idx_customer_sessions_customer_id ON customer_sessions(customer_id);
CREATE INDEX IF NOT EXISTS idx_customer_sessions_expires_at ON customer_sessions(expires_at);

CREATE INDEX IF NOT EXISTS idx_customer_favorites_customer_id ON customer_favorites(customer_id);
CREATE INDEX IF NOT EXISTS idx_customer_favorites_menu_item ON customer_favorites(menu_item_id);

CREATE INDEX IF NOT EXISTS idx_loyalty_transactions_customer_id ON loyalty_transactions(customer_id);
CREATE INDEX IF NOT EXISTS idx_loyalty_transactions_order_id ON loyalty_transactions(order_id);
CREATE INDEX IF NOT EXISTS idx_loyalty_transactions_type ON loyalty_transactions(transaction_type);

CREATE INDEX IF NOT EXISTS idx_order_feedback_order_id ON order_feedback(order_id);
CREATE INDEX IF NOT EXISTS idx_order_feedback_customer_id ON order_feedback(customer_id);
CREATE INDEX IF NOT EXISTS idx_order_feedback_rating ON order_feedback(overall_rating);

CREATE INDEX IF NOT EXISTS idx_kitchen_display_order_id ON kitchen_display_orders(order_id);
CREATE INDEX IF NOT EXISTS idx_kitchen_display_status ON kitchen_display_orders(kitchen_status);
CREATE INDEX IF NOT EXISTS idx_kitchen_display_priority ON kitchen_display_orders(priority);

-- Triggers for Updated At Timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_cafe_orders_updated_at BEFORE UPDATE ON cafe_orders FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_customers_updated_at BEFORE UPDATE ON customers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_customer_sessions_updated_at BEFORE UPDATE ON customer_sessions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_customer_favorites_updated_at BEFORE UPDATE ON customer_favorites FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_order_feedback_updated_at BEFORE UPDATE ON order_feedback FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_kitchen_display_orders_updated_at BEFORE UPDATE ON kitchen_display_orders FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- RLS (Row Level Security) Policies
-- Enable RLS on all tables
ALTER TABLE cafe_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE loyalty_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_feedback ENABLE ROW LEVEL SECURITY;
ALTER TABLE kitchen_display_orders ENABLE ROW LEVEL SECURITY;

-- Staff can access all records
CREATE POLICY "Staff can access all cafe orders" ON cafe_orders FOR ALL USING (true);
CREATE POLICY "Staff can access all customers" ON customers FOR ALL USING (true);
CREATE POLICY "Staff can access all customer sessions" ON customer_sessions FOR ALL USING (true);
CREATE POLICY "Staff can access all customer favorites" ON customer_favorites FOR ALL USING (true);
CREATE POLICY "Staff can access all loyalty transactions" ON loyalty_transactions FOR ALL USING (true);
CREATE POLICY "Staff can access all order feedback" ON order_feedback FOR ALL USING (true);
CREATE POLICY "Staff can access all kitchen display orders" ON kitchen_display_orders FOR ALL USING (true);

-- Sample Data for Testing
INSERT INTO customers (
    first_name, last_name, email, phone, 
    loyalty_points, loyalty_tier, 
    favorite_items, dietary_restrictions,
    communication_preferences
) VALUES 
(
    'John', 'Doe', 'john.doe@example.com', '555-0123',
    150, 'bronze',
    '["coffee_latte", "sandwich_avocado"]'::jsonb,
    ARRAY['gluten-free'],
    '{"email": true, "sms": false, "push": true}'::jsonb
),
(
    'Jane', 'Smith', 'jane.smith@example.com', '555-0456',
    750, 'silver',
    '["smoothie_protein", "salad_quinoa"]'::jsonb,
    ARRAY['vegan', 'nut-free'],
    '{"email": true, "sms": true, "push": true}'::jsonb
),
(
    'Mike', 'Johnson', 'mike.johnson@example.com', '555-0789',
    1200, 'gold',
    '["coffee_americano", "energy_balls"]'::jsonb,
    ARRAY[]::text[],
    '{"email": true, "sms": true, "push": false}'::jsonb
)
ON CONFLICT (email) DO NOTHING;

-- Comments for Documentation
COMMENT ON TABLE cafe_orders IS 'Stores all customer orders from kiosk, mobile, and online interfaces';
COMMENT ON TABLE customers IS 'Registered customers with accounts and loyalty program data';
COMMENT ON TABLE customer_sessions IS 'Temporary sessions for guest orders and kiosk interactions';
COMMENT ON TABLE customer_favorites IS 'Customer favorite items and customizations';
COMMENT ON TABLE loyalty_transactions IS 'Track points earned and redeemed in loyalty program';
COMMENT ON TABLE order_feedback IS 'Customer feedback and ratings for orders';
COMMENT ON TABLE kitchen_display_orders IS 'Integration with kitchen display system for order management';