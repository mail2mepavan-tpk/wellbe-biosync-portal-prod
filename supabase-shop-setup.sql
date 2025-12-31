-- Be Well LifeStyle Centers - Shop Database Setup
-- Creates tables for online store functionality

-- Products table
CREATE TABLE IF NOT EXISTS products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    price_cents INTEGER NOT NULL,
    member_price_cents INTEGER,
    image_url TEXT,
    category TEXT DEFAULT 'wellness',
    inventory_count INTEGER DEFAULT 0,
    active BOOLEAN DEFAULT true,
    stripe_price_id TEXT,
    stripe_member_price_id TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Orders table
CREATE TABLE IF NOT EXISTS orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    stripe_session_id TEXT UNIQUE,
    customer_email TEXT NOT NULL,
    customer_name TEXT,
    total_cents INTEGER NOT NULL,
    status TEXT DEFAULT 'pending',
    is_member BOOLEAN DEFAULT false,
    shipping_address JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Order items table
CREATE TABLE IF NOT EXISTS order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id),
    quantity INTEGER NOT NULL,
    price_cents INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert Be Well LifeStyle Centers products
INSERT INTO products (name, description, price_cents, member_price_cents, category, inventory_count, active) VALUES
('Glycine Supplement', 'Pure glycine amino acid supplement for better sleep, cognitive function, and muscle recovery. Supports collagen production and nervous system health.', 3500, 2800, 'supplements', 50, true),
('Magnesium Complex', 'High-absorption magnesium supplement combining multiple forms for optimal bioavailability. Supports muscle recovery, relaxation, and sleep quality.', 4200, 3400, 'supplements', 50, true),
('Gift Certificate - $50', 'Gift certificate for any Be Well LifeStyle Centers services including chiropractic, IV therapy, massage, and more', 5000, 5000, 'gift-cards', 999, true),
('Gift Certificate - $100', 'Gift certificate for any Be Well LifeStyle Centers services including chiropractic, IV therapy, massage, and more', 10000, 10000, 'gift-cards', 999, true),
('Gift Certificate - $200', 'Gift certificate for any Be Well LifeStyle Centers services including chiropractic, IV therapy, massage, and more', 20000, 20000, 'gift-cards', 999, true);

-- Enable Row Level Security
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

-- RLS Policies for products (public read)
CREATE POLICY "Anyone can view active products" ON products
    FOR SELECT USING (active = true);

-- RLS Policies for orders (users can only see their own)
CREATE POLICY "Users can view their own orders" ON orders
    FOR SELECT USING (customer_email = auth.jwt() ->> 'email');

CREATE POLICY "Users can insert their own orders" ON orders
    FOR INSERT WITH CHECK (customer_email = auth.jwt() ->> 'email');

-- RLS Policies for order_items (through orders)
CREATE POLICY "Users can view their order items" ON order_items
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM orders 
            WHERE orders.id = order_items.order_id 
            AND orders.customer_email = auth.jwt() ->> 'email'
        )
    );

-- Admin policies (for staff management)
-- Note: Uncomment this policy after creating staff_accounts table
-- CREATE POLICY "Staff can manage all products" ON products
--     FOR ALL USING (
--         auth.jwt() ->> 'email' IN (
--             SELECT email FROM staff_accounts WHERE role IN ('admin', 'manager')
--         )
--     );

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_products_active ON products(active);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_orders_customer_email ON orders(customer_email);
CREATE INDEX IF NOT EXISTS idx_orders_stripe_session ON orders(stripe_session_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);

-- Update trigger for updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_products_updated_at BEFORE UPDATE ON products
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_orders_updated_at BEFORE UPDATE ON orders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();