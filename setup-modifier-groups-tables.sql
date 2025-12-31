-- Create modifier_groups table
CREATE TABLE IF NOT EXISTS modifier_groups (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(name)
);

-- Add modifier_group_id to cafe_modifiers if it doesn't exist
ALTER TABLE cafe_modifiers 
ADD COLUMN IF NOT EXISTS modifier_group_id UUID REFERENCES modifier_groups(id) ON DELETE CASCADE;

-- Create cafe_item_modifier_groups table to link items to modifier groups
CREATE TABLE IF NOT EXISTS cafe_item_modifier_groups (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    item_id UUID NOT NULL REFERENCES cafe_items(id) ON DELETE CASCADE,
    modifier_group_id UUID NOT NULL REFERENCES modifier_groups(id) ON DELETE CASCADE,
    is_required BOOLEAN DEFAULT false,
    max_selections INTEGER DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(item_id, modifier_group_id)
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_cafe_modifiers_group_id ON cafe_modifiers(modifier_group_id);
CREATE INDEX IF NOT EXISTS idx_cafe_item_modifier_groups_item_id ON cafe_item_modifier_groups(item_id);
CREATE INDEX IF NOT EXISTS idx_cafe_item_modifier_groups_modifier_group_id ON cafe_item_modifier_groups(modifier_group_id);

-- Enable Row Level Security
ALTER TABLE modifier_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE cafe_item_modifier_groups ENABLE ROW LEVEL SECURITY;

-- Create policies for modifier_groups
CREATE POLICY "Enable read access for all users" ON modifier_groups
    FOR SELECT USING (true);

CREATE POLICY "Enable insert for all users" ON modifier_groups
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Enable update for all users" ON modifier_groups
    FOR UPDATE USING (true);

CREATE POLICY "Enable delete for all users" ON modifier_groups
    FOR DELETE USING (true);

-- Create policies for cafe_item_modifier_groups
CREATE POLICY "Enable read access for all users" ON cafe_item_modifier_groups
    FOR SELECT USING (true);

CREATE POLICY "Enable insert for all users" ON cafe_item_modifier_groups
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Enable update for all users" ON cafe_item_modifier_groups
    FOR UPDATE USING (true);

CREATE POLICY "Enable delete for all users" ON cafe_item_modifier_groups
    FOR DELETE USING (true);

-- Insert some example modifier groups to get started
INSERT INTO modifier_groups (name, description) VALUES 
    ('Smoothie & Bowl Add-ons', 'Additional ingredients for smoothies and bowls'),
    ('Bagel Toppings', 'Toppings and spreads for bagels'),
    ('Sandwich Add-ons', 'Extra ingredients for sandwiches and wraps'),
    ('Drink Customizations', 'Size options and modifications for beverages')
ON CONFLICT (name) DO NOTHING;

-- Add some example modifiers to the Smoothie & Bowl Add-ons group
WITH smoothie_group AS (
    SELECT id FROM modifier_groups WHERE name = 'Smoothie & Bowl Add-ons' LIMIT 1
)
INSERT INTO cafe_modifiers (name, modifier_group_id, group_name, price_delta_cents, is_active) 
SELECT 
    modifier_name,
    smoothie_group.id,
    'Smoothie & Bowl Add-ons',
    price_cents,
    true
FROM smoothie_group,
(VALUES 
    ('Banana', 150),
    ('Blueberries', 125),
    ('Strawberries', 125),
    ('Mango', 175),
    ('Pineapple', 150),
    ('Spinach', 100),
    ('Kale', 100),
    ('Protein Powder', 300),
    ('Almond Butter', 250),
    ('Peanut Butter', 225),
    ('Chia Seeds', 150),
    ('Flax Seeds', 125),
    ('Hemp Hearts', 175),
    ('Coconut Flakes', 100),
    ('Granola', 150)
) AS t(modifier_name, price_cents)
WHERE NOT EXISTS (
    SELECT 1 FROM cafe_modifiers 
    WHERE name = t.modifier_name 
    AND modifier_group_id = smoothie_group.id
);