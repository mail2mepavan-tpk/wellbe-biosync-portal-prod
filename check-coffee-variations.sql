-- Check if variations exist for Drip Hot Coffee
-- First, find the coffee item
SELECT 
    id,
    name,
    sku,
    price_cents
FROM cafe_items 
WHERE LOWER(name) LIKE '%drip hot coffee%'
   OR LOWER(name) LIKE '%drip%coffee%'
   OR LOWER(name) LIKE '%hot coffee%';

-- Then check for any add-ons with category='variation' for coffee items
SELECT 
    ci.name as item_name,
    ia.* 
FROM item_add_ons ia
JOIN cafe_items ci ON ia.item_id = ci.id
WHERE (LOWER(ci.name) LIKE '%coffee%' OR LOWER(ci.name) LIKE '%drip%')
  AND ia.category = 'variation'
ORDER BY ci.name, ia.display_order;

-- Also check ALL variations in the system to understand the pattern
SELECT 
    ci.name as item_name,
    ia.name as variation_name,
    ia.price_cents,
    ia.category,
    ia.is_active,
    ia.display_order
FROM item_add_ons ia
JOIN cafe_items ci ON ia.item_id = ci.id
WHERE ia.category = 'variation'
ORDER BY ci.name, ia.display_order;

-- Check if there are any add-ons at all for coffee items
SELECT 
    ci.name as item_name,
    ia.name as addon_name,
    ia.category,
    ia.price_cents,
    ia.is_active
FROM item_add_ons ia
JOIN cafe_items ci ON ia.item_id = ci.id
WHERE LOWER(ci.name) LIKE '%coffee%'
ORDER BY ci.name, ia.category, ia.display_order;