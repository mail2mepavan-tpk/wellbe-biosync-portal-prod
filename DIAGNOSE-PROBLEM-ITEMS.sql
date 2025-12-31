-- DIAGNOSTIC QUERIES FOR PROBLEMATIC CAFE ITEMS
-- Items reported as problematic:
-- - Simple Juice
-- - Angry Dragon Shot  
-- - Celery Juice
-- - Super Green Shot
-- - Tummy Tonic
-- - Autumn Oatmeal Bowl
-- - Chocolate Acai Bowl
-- - Chocolate Oatmeal Bowl

-- =====================================================
-- 1. FIND THESE SPECIFIC ITEMS
-- =====================================================
SELECT 'STEP 1: Finding problematic items' as diagnostic_step;

SELECT 
    id,
    name,
    sku,
    is_active,
    created_at,
    updated_at
FROM cafe_items 
WHERE LOWER(name) IN (
    'simple juice',
    'angry dragon shot',
    'celery juice',
    'super green shot',
    'tummy tonic',
    'autumn oatmeal bowl',
    'chocolate acai bowl',
    'chocolate oatmeal bowl'
)
ORDER BY name;

-- Store item IDs for further analysis
WITH problem_items AS (
    SELECT id, name 
    FROM cafe_items 
    WHERE LOWER(name) IN (
        'simple juice',
        'angry dragon shot',
        'celery juice',
        'super green shot',
        'tummy tonic',
        'autumn oatmeal bowl',
        'chocolate acai bowl',
        'chocolate oatmeal bowl'
    )
)
SELECT 
    'Found ' || COUNT(*) || ' problematic items' as result
FROM problem_items;

-- =====================================================
-- 2. CHECK MODIFIER GROUP ASSIGNMENTS
-- =====================================================
SELECT 'STEP 2: Checking modifier group assignments' as diagnostic_step;

WITH problem_items AS (
    SELECT id, name 
    FROM cafe_items 
    WHERE LOWER(name) IN (
        'simple juice',
        'angry dragon shot',
        'celery juice',
        'super green shot',
        'tummy tonic',
        'autumn oatmeal bowl',
        'chocolate acai bowl',
        'chocolate oatmeal bowl'
    )
)
SELECT 
    pi.name as item_name,
    COUNT(img.id) as modifier_group_count,
    string_agg(mg.name, ', ') as assigned_groups
FROM problem_items pi
LEFT JOIN cafe_item_modifier_groups img ON pi.id = img.item_id
LEFT JOIN cafe_modifier_groups mg ON img.modifier_group_id = mg.id
GROUP BY pi.id, pi.name
ORDER BY pi.name;

-- =====================================================
-- 3. COMPARE WITH WORKING ITEMS (e.g., other bowls/juices)
-- =====================================================
SELECT 'STEP 3: Comparing with working items' as diagnostic_step;

-- Find similar items that ARE working
WITH working_items AS (
    SELECT id, name 
    FROM cafe_items 
    WHERE (LOWER(name) LIKE '%bowl%' OR LOWER(name) LIKE '%juice%' OR LOWER(name) LIKE '%shot%')
    AND LOWER(name) NOT IN (
        'simple juice',
        'angry dragon shot',
        'celery juice',
        'super green shot',
        'tummy tonic',
        'autumn oatmeal bowl',
        'chocolate acai bowl',
        'chocolate oatmeal bowl'
    )
    AND is_active = true
    LIMIT 10
)
SELECT 
    wi.name as working_item,
    COUNT(img.id) as modifier_group_count,
    string_agg(mg.name, ', ') as assigned_groups
FROM working_items wi
LEFT JOIN cafe_item_modifier_groups img ON wi.id = img.item_id
LEFT JOIN cafe_modifier_groups mg ON img.modifier_group_id = mg.id
GROUP BY wi.id, wi.name
ORDER BY modifier_group_count DESC;

-- =====================================================
-- 4. CHECK ADD-ONS AND EXTRAS
-- =====================================================
SELECT 'STEP 4: Checking add-ons and extras for problem items' as diagnostic_step;

WITH problem_items AS (
    SELECT id, name 
    FROM cafe_items 
    WHERE LOWER(name) IN (
        'simple juice',
        'angry dragon shot',
        'celery juice',
        'super green shot',
        'tummy tonic',
        'autumn oatmeal bowl',
        'chocolate acai bowl',
        'chocolate oatmeal bowl'
    )
)
SELECT 
    pi.name as item_name,
    'add-ons' as type,
    COUNT(a.id) as count,
    string_agg(a.name || ' ($' || (a.price_cents/100.0)::decimal(10,2) || ')', ', ') as items
FROM problem_items pi
LEFT JOIN item_add_ons a ON pi.id = a.item_id AND a.is_active = true
GROUP BY pi.id, pi.name

UNION ALL

SELECT 
    pi.name as item_name,
    'extras' as type,
    COUNT(e.id) as count,
    string_agg(e.name || ' ($' || (e.price_cents/100.0)::decimal(10,2) || ')', ', ') as items
FROM problem_items pi
LEFT JOIN item_extras e ON pi.id = e.item_id AND e.is_active = true
GROUP BY pi.id, pi.name
ORDER BY item_name, type;

-- =====================================================
-- 5. CHECK WHAT MODIFIERS ARE AVAILABLE GLOBALLY
-- =====================================================
SELECT 'STEP 5: All available modifier groups and counts' as diagnostic_step;

SELECT 
    mg.name as modifier_group,
    mg.max_selections,
    mg.is_required,
    COUNT(m.id) as modifier_count,
    COUNT(DISTINCT img.item_id) as items_using_this_group
FROM cafe_modifier_groups mg
LEFT JOIN cafe_modifiers m ON m.group_name = mg.name
LEFT JOIN cafe_item_modifier_groups img ON img.modifier_group_id = mg.id
WHERE mg.is_active = true
GROUP BY mg.id, mg.name, mg.max_selections, mg.is_required
ORDER BY items_using_this_group DESC, mg.name;

-- =====================================================
-- 6. SHOW ALL MODIFIERS THAT WOULD APPEAR
-- =====================================================
SELECT 'STEP 6: All modifiers by group' as diagnostic_step;

SELECT 
    m.group_name,
    COUNT(*) as modifier_count,
    string_agg(m.name || ' ($' || (m.price_delta_cents/100.0)::decimal(10,2) || ')', ', ') as modifiers
FROM cafe_modifiers m
WHERE m.is_active = true
GROUP BY m.group_name
ORDER BY m.group_name;

-- =====================================================
-- 7. DIAGNOSIS SUMMARY
-- =====================================================
SELECT 'STEP 7: Diagnosis Summary' as diagnostic_step;

WITH problem_items AS (
    SELECT id, name 
    FROM cafe_items 
    WHERE LOWER(name) IN (
        'simple juice',
        'angry dragon shot',
        'celery juice',
        'super green shot',
        'tummy tonic',
        'autumn oatmeal bowl',
        'chocolate acai bowl',
        'chocolate oatmeal bowl'
    )
),
problem_summary AS (
    SELECT 
        pi.name as item_name,
        COUNT(DISTINCT img.id) as modifier_groups_assigned,
        COUNT(DISTINCT a.id) as addons_count,
        COUNT(DISTINCT e.id) as extras_count
    FROM problem_items pi
    LEFT JOIN cafe_item_modifier_groups img ON pi.id = img.item_id
    LEFT JOIN item_add_ons a ON pi.id = a.item_id AND a.is_active = true
    LEFT JOIN item_extras e ON pi.id = e.item_id AND e.is_active = true
    GROUP BY pi.id, pi.name
)
SELECT 
    item_name,
    CASE 
        WHEN modifier_groups_assigned = 0 AND addons_count = 0 AND extras_count = 0 
        THEN '❌ NO MODIFIERS: Item has no modifier groups, add-ons, or extras assigned'
        WHEN modifier_groups_assigned = 0 
        THEN '⚠️ NO GROUPS: Item relies only on add-ons/extras, no modifier groups'
        ELSE '✅ HAS GROUPS: Item has ' || modifier_groups_assigned || ' modifier groups'
    END as diagnosis,
    modifier_groups_assigned,
    addons_count,
    extras_count
FROM problem_summary
ORDER BY item_name;

-- =====================================================
-- 8. LIKELY ROOT CAUSE
-- =====================================================
SELECT 'LIKELY ISSUE:' as diagnosis;
SELECT 'If items show ALL modifiers instead of filtered ones, it means:' as explanation
UNION ALL
SELECT '1. Items have NO modifier groups assigned in cafe_item_modifier_groups table'
UNION ALL  
SELECT '2. Frontend code falls back to showing ALL modifiers when no specific groups are assigned'
UNION ALL
SELECT '3. Solution: Assign appropriate modifier groups to these items';

-- =====================================================
-- 9. CHECK WHAT'S HAPPENING IN THE CODE
-- =====================================================
SELECT 'Code Analysis Needed:' as next_step;
SELECT 'Check cafe-catalog.js lines 255-285 where it filters modifiers:' as location
UNION ALL
SELECT 'if (assignedGroupNames.length === 0 || assignedGroupNames.includes(groupName))' as problematic_line
UNION ALL
SELECT 'This means: If NO groups assigned, it shows ALL modifiers!' as explanation;