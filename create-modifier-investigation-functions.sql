-- SQL Functions for Modifier Investigation
-- Run these in Supabase SQL Editor before using the investigation tool

-- Function 1: Get detailed duplicate modifiers
CREATE OR REPLACE FUNCTION get_duplicate_modifiers_detailed()
RETURNS TABLE (
    modifier_name text,
    group_name text,
    duplicate_count bigint,
    ids uuid[],
    created_dates timestamptz[]
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        cm.name as modifier_name,
        COALESCE(cm.group_name, 'NO_GROUP') as group_name,
        COUNT(*) as duplicate_count,
        array_agg(cm.id ORDER BY cm.created_at) as ids,
        array_agg(cm.created_at ORDER BY cm.created_at) as created_dates
    FROM cafe_modifiers cm
    GROUP BY cm.name, cm.group_name
    HAVING COUNT(*) > 1
    ORDER BY duplicate_count DESC, cm.name;
END;
$$ LANGUAGE plpgsql;

-- Function 2: Check modifier constraints
CREATE OR REPLACE FUNCTION check_modifier_constraints()
RETURNS TABLE (
    constraint_name text,
    table_name text,
    constraint_type text
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        tc.constraint_name::text,
        tc.table_name::text,
        tc.constraint_type::text
    FROM information_schema.table_constraints tc
    WHERE tc.table_name IN ('cafe_modifiers', 'cafe_modifier_groups')
    AND tc.constraint_type IN ('UNIQUE', 'PRIMARY KEY');
END;
$$ LANGUAGE plpgsql;

-- Function 3: Get modifier creation timeline
CREATE OR REPLACE FUNCTION get_modifier_creation_timeline(hours_back integer DEFAULT 24)
RETURNS TABLE (
    hour_slot timestamptz,
    modifiers_created bigint,
    unique_names bigint,
    duplicate_creations bigint
) AS $$
BEGIN
    RETURN QUERY
    WITH hourly_data AS (
        SELECT 
            date_trunc('hour', created_at) as hour_slot,
            COUNT(*) as total_created,
            COUNT(DISTINCT name) as unique_names_created
        FROM cafe_modifiers
        WHERE created_at >= NOW() - INTERVAL '1 hour' * hours_back
        GROUP BY date_trunc('hour', created_at)
    )
    SELECT 
        hd.hour_slot,
        hd.total_created as modifiers_created,
        hd.unique_names_created as unique_names,
        (hd.total_created - hd.unique_names_created) as duplicate_creations
    FROM hourly_data hd
    ORDER BY hd.hour_slot DESC;
END;
$$ LANGUAGE plpgsql;

-- Function 4: Find rapid creation patterns (modifiers created within 1 minute)
CREATE OR REPLACE FUNCTION find_rapid_modifier_creation()
RETURNS TABLE (
    modifier1_name text,
    modifier1_id uuid,
    modifier2_name text,
    modifier2_id uuid,
    seconds_apart numeric,
    created_at_1 timestamptz,
    created_at_2 timestamptz
) AS $$
BEGIN
    RETURN QUERY
    WITH ordered_modifiers AS (
        SELECT 
            id,
            name,
            created_at,
            LAG(id) OVER (ORDER BY created_at) as prev_id,
            LAG(name) OVER (ORDER BY created_at) as prev_name,
            LAG(created_at) OVER (ORDER BY created_at) as prev_created_at
        FROM cafe_modifiers
        WHERE created_at >= NOW() - INTERVAL '7 days'
    )
    SELECT 
        om.prev_name as modifier1_name,
        om.prev_id as modifier1_id,
        om.name as modifier2_name,
        om.id as modifier2_id,
        EXTRACT(EPOCH FROM (om.created_at - om.prev_created_at))::numeric as seconds_apart,
        om.prev_created_at as created_at_1,
        om.created_at as created_at_2
    FROM ordered_modifiers om
    WHERE om.prev_id IS NOT NULL
    AND EXTRACT(EPOCH FROM (om.created_at - om.prev_created_at)) < 60 -- Within 60 seconds
    ORDER BY om.created_at DESC
    LIMIT 50;
END;
$$ LANGUAGE plpgsql;

-- Function 5: Check for numbered duplicate patterns
CREATE OR REPLACE FUNCTION find_numbered_duplicate_patterns()
RETURNS TABLE (
    base_name text,
    variations text[],
    variation_count bigint,
    group_names text[]
) AS $$
BEGIN
    RETURN QUERY
    WITH normalized_names AS (
        SELECT 
            id,
            name,
            group_name,
            -- Remove common number patterns: (1), (2), _1, _2, -1, -2, etc.
            REGEXP_REPLACE(
                REGEXP_REPLACE(
                    REGEXP_REPLACE(
                        REGEXP_REPLACE(name, '\s*\(\d+\)\s*$', ''),
                        '\s*_\d+\s*$', ''
                    ),
                    '\s*-\d+\s*$', ''
                ),
                '\s+\d+$', ''
            ) as base_name
        FROM cafe_modifiers
    )
    SELECT 
        nn.base_name,
        array_agg(DISTINCT nn.name ORDER BY nn.name) as variations,
        COUNT(DISTINCT nn.name) as variation_count,
        array_agg(DISTINCT nn.group_name ORDER BY nn.group_name) as group_names
    FROM normalized_names nn
    GROUP BY nn.base_name
    HAVING COUNT(DISTINCT nn.name) > 1
    ORDER BY COUNT(DISTINCT nn.name) DESC;
END;
$$ LANGUAGE plpgsql;

-- Function 6: Analyze modifier-item assignments for orphans
CREATE OR REPLACE FUNCTION analyze_modifier_assignments()
RETURNS TABLE (
    analysis_type text,
    count bigint,
    details jsonb
) AS $$
BEGIN
    -- Modifiers without groups
    RETURN QUERY
    SELECT 
        'Modifiers without groups'::text as analysis_type,
        COUNT(*)::bigint as count,
        jsonb_build_object(
            'sample_modifiers', 
            jsonb_agg(jsonb_build_object('id', id, 'name', name) ORDER BY created_at DESC)
        ) as details
    FROM cafe_modifiers
    WHERE group_name IS NULL AND modifier_group_id IS NULL
    HAVING COUNT(*) > 0;
    
    -- Groups without modifiers
    RETURN QUERY
    SELECT 
        'Groups without modifiers'::text as analysis_type,
        COUNT(*)::bigint as count,
        jsonb_build_object(
            'sample_groups', 
            jsonb_agg(jsonb_build_object('id', id, 'name', name) ORDER BY created_at DESC)
        ) as details
    FROM cafe_modifier_groups cmg
    WHERE NOT EXISTS (
        SELECT 1 FROM cafe_modifiers cm 
        WHERE cm.modifier_group_id = cmg.id 
        OR cm.group_name = cmg.name
    )
    HAVING COUNT(*) > 0;
    
    -- Items without any modifier assignments
    RETURN QUERY
    WITH items_with_modifiers AS (
        SELECT DISTINCT item_id
        FROM cafe_item_modifier_groups
    )
    SELECT 
        'Items without modifier assignments'::text as analysis_type,
        COUNT(*)::bigint as count,
        jsonb_build_object(
            'sample_items', 
            jsonb_agg(jsonb_build_object('id', ci.id, 'name', ci.name) ORDER BY ci.created_at DESC)
        ) as details
    FROM cafe_items ci
    WHERE ci.id NOT IN (SELECT item_id FROM items_with_modifiers)
    AND ci.is_active = true
    HAVING COUNT(*) > 0
    LIMIT 10;
END;
$$ LANGUAGE plpgsql;

-- Quick test to see if functions work
SELECT 'Testing functions...' as status;
SELECT * FROM get_duplicate_modifiers_detailed() LIMIT 5;
SELECT * FROM check_modifier_constraints();