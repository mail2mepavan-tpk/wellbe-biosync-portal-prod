-- SIMPLE ADD-ONS AND EXTRAS SYSTEM
-- Database schema for easy café ordering system
-- Execute in Supabase SQL Editor

-- =====================================================
-- 1. CREATE SIMPLE ADD-ONS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS item_add_ons (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    item_id UUID REFERENCES cafe_items(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    price_cents INTEGER NOT NULL DEFAULT 0,
    category VARCHAR(100), -- 'smoothie', 'burger', 'bowl', etc.
    is_active BOOLEAN DEFAULT true,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- 2. CREATE SIMPLE EXTRAS TABLE  
-- =====================================================
CREATE TABLE IF NOT EXISTS item_extras (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    item_id UUID REFERENCES cafe_items(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    price_cents INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    display_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- 3. CREATE ORDER ADD-ONS TRACKING TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS order_item_add_ons (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    order_item_id UUID REFERENCES cafe_order_items(id) ON DELETE CASCADE,
    add_on_id UUID REFERENCES item_add_ons(id),
    add_on_name VARCHAR(255) NOT NULL, -- Store name in case add-on is deleted
    price_cents INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- 4. CREATE ORDER EXTRAS TRACKING TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS order_item_extras (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    order_item_id UUID REFERENCES cafe_order_items(id) ON DELETE CASCADE,
    extra_id UUID REFERENCES item_extras(id),
    extra_name VARCHAR(255) NOT NULL, -- Store name in case extra is deleted
    price_cents INTEGER NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- =====================================================
-- 5. CREATE INDEXES FOR PERFORMANCE
-- =====================================================
CREATE INDEX IF NOT EXISTS idx_item_add_ons_item_id ON item_add_ons(item_id);
CREATE INDEX IF NOT EXISTS idx_item_add_ons_category ON item_add_ons(category);
CREATE INDEX IF NOT EXISTS idx_item_add_ons_active ON item_add_ons(is_active);

CREATE INDEX IF NOT EXISTS idx_item_extras_item_id ON item_extras(item_id);
CREATE INDEX IF NOT EXISTS idx_item_extras_active ON item_extras(is_active);

CREATE INDEX IF NOT EXISTS idx_order_item_add_ons_order_item ON order_item_add_ons(order_item_id);
CREATE INDEX IF NOT EXISTS idx_order_item_extras_order_item ON order_item_extras(order_item_id);

-- =====================================================
-- 6. INSERT SAMPLE DATA - SMOOTHIE ADD-ONS
-- =====================================================
DO $$
DECLARE
    smoothie_item_id UUID;
BEGIN
    -- Find a smoothie item (or create sample if none exists)
    SELECT id INTO smoothie_item_id FROM cafe_items WHERE LOWER(name) LIKE '%smoothie%' LIMIT 1;
    
    IF smoothie_item_id IS NOT NULL THEN
        -- Insert smoothie add-ons
        INSERT INTO item_add_ons (item_id, name, price_cents, category, display_order) VALUES
        (smoothie_item_id, 'Extra Protein - Vanilla', 300, 'smoothie', 1),
        (smoothie_item_id, 'Extra Protein - Chocolate', 300, 'smoothie', 2),
        (smoothie_item_id, 'Blueberries', 150, 'smoothie', 3),
        (smoothie_item_id, 'Strawberries', 150, 'smoothie', 4),
        (smoothie_item_id, 'Chia Seeds', 100, 'smoothie', 5),
        (smoothie_item_id, 'Extra Thick', 0, 'smoothie', 6);
        
        -- Insert smoothie extras
        INSERT INTO item_extras (item_id, name, price_cents, display_order) VALUES
        (smoothie_item_id, 'Side of Granola', 250, 1),
        (smoothie_item_id, 'Extra Cup', 100, 2);
        
        RAISE NOTICE 'Sample smoothie add-ons and extras created for item: %', smoothie_item_id;
    END IF;
END $$;

-- =====================================================
-- 7. INSERT SAMPLE DATA - BURGER ADD-ONS (if burger exists)
-- =====================================================
DO $$
DECLARE
    burger_item_id UUID;
BEGIN
    -- Find a burger item
    SELECT id INTO burger_item_id FROM cafe_items WHERE LOWER(name) LIKE '%burger%' LIMIT 1;
    
    IF burger_item_id IS NOT NULL THEN
        -- Insert burger add-ons
        INSERT INTO item_add_ons (item_id, name, price_cents, category, display_order) VALUES
        (burger_item_id, 'Extra Patty', 400, 'burger', 1),
        (burger_item_id, 'Bacon', 200, 'burger', 2),
        (burger_item_id, 'Extra Cheese', 150, 'burger', 3),
        (burger_item_id, 'Avocado', 200, 'burger', 4),
        (burger_item_id, 'No Pickles', 0, 'burger', 5);
        
        -- Insert burger extras
        INSERT INTO item_extras (item_id, name, price_cents, display_order) VALUES
        (burger_item_id, 'Fries', 350, 1),
        (burger_item_id, 'Tots', 400, 2),
        (burger_item_id, 'Side Salad', 450, 3);
        
        RAISE NOTICE 'Sample burger add-ons and extras created for item: %', burger_item_id;
    END IF;
END $$;

-- =====================================================
-- 8. VERIFICATION QUERIES
-- =====================================================
SELECT 'Add-ons created:' as info, COUNT(*) as count FROM item_add_ons;
SELECT 'Extras created:' as info, COUNT(*) as count FROM item_extras;

-- Show sample data
SELECT 
    i.name as item_name,
    a.name as add_on_name,
    a.price_cents,
    a.category
FROM item_add_ons a
JOIN cafe_items i ON a.item_id = i.id
ORDER BY i.name, a.display_order;

SELECT 'Simple Add-Ons and Extras system created successfully!' as result;