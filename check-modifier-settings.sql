-- Check modifier group settings and max_selections
SELECT 
    mg.name as group_name,
    mg.description,
    img.max_selections,
    img.is_required,
    i.name as item_name
FROM cafe_item_modifier_groups img
JOIN cafe_modifier_groups mg ON img.modifier_group_id = mg.id
JOIN cafe_items i ON img.item_id = i.id
WHERE i.name LIKE '%Acai%'
ORDER BY i.name, mg.name;

-- Also check the modifier groups directly
SELECT * FROM cafe_modifier_groups WHERE name LIKE '%Smoothie%';

-- Check what modifiers are in the Smoothie Add Ons group
SELECT 
    mg.name as group_name,
    mg.id as group_id,
    m.name as modifier_name,
    m.price_delta_cents
FROM cafe_modifier_groups mg
LEFT JOIN cafe_modifiers m ON m.modifier_group_id = mg.id
WHERE mg.name LIKE '%Smoothie%'
ORDER BY mg.name, m.name;