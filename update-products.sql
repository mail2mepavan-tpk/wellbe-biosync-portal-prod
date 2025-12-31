-- Update Be Well Shop with Real Products
-- Run this to replace dummy products with actual Glycine and Magnesium supplements

-- First, clear out any existing products
DELETE FROM products;

-- Insert real Be Well LifeStyle Centers products
INSERT INTO products (name, description, price_cents, member_price_cents, category, inventory_count, active) VALUES
('Glycine Supplement', 'Pure glycine amino acid supplement for better sleep, cognitive function, and muscle recovery. Supports collagen production and nervous system health.', 3500, 2800, 'supplements', 50, true),
('Magnesium Complex', 'High-absorption magnesium supplement combining multiple forms for optimal bioavailability. Supports muscle recovery, relaxation, and sleep quality.', 4200, 3400, 'supplements', 50, true),
('Gift Card', 'Physical gift card that can be mailed to recipient or picked up in office. Choose your own amount at checkout (minimum $25). Card can be used for services and additional funds can be added.', 2500, 2500, 'gift-cards', 999, true);