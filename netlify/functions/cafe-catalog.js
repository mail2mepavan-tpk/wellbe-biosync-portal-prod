// cafe-catalog.js - Public catalog endpoint
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY
);

exports.handler = async (event) => {
    const headers = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    };

    // Handle preflight
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers };
    }

    // Only allow GET
    if (event.httpMethod !== 'GET') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { location } = event.queryStringParameters || {};
        
        if (!location) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Location parameter required' })
            };
        }

        // Get location ID
        const { data: locationData, error: locationError } = await supabase
            .from('cafe_locations')
            .select('id, name')
            .eq('code', location.toUpperCase())
            .single();

        if (locationError || !locationData) {
            return {
                statusCode: 404,
                headers,
                body: JSON.stringify({ error: 'Location not found' })
            };
        }

        // Get categories (exclude add-on categories from main display)
        const { data: categories, error: categoriesError } = await supabase
            .from('cafe_categories')
            .select('*')
            .eq('is_active', true)
            .order('sort_index');

        if (categoriesError) throw categoriesError;

        // Get items (first try with location-specific data, fallback if tables don't exist)
        let items, itemsError;
        let hasLocationData = true;
        
        try {
            const { data: itemsWithLocation, error: locationError } = await supabase
                .from('cafe_items')
                .select(`
                    *,
                    cafe_item_locations!left(
                        location_id,
                        price_cents,
                        is_available,
                        stock_on_hand,
                        sold_out
                    ),
                    cafe_item_category_map(
                        category_id
                    )
                `)
                .eq('is_active', true);
            
            items = itemsWithLocation;
            itemsError = locationError;
        } catch (err) {
            // Fallback: Try without location data if tables don't exist
            hasLocationData = false;
            const { data: basicItems, error: basicError } = await supabase
                .from('cafe_items')
                .select(`
                    *,
                    cafe_item_category_map(
                        category_id
                    )
                `)
                .eq('is_active', true);
            
            items = basicItems;
            itemsError = basicError;
        }

        if (itemsError) throw itemsError;
        
        // Filter items based on whether we have location data
        let filteredItems;
        if (hasLocationData) {
            filteredItems = items.filter(item => {
                if (!item.cafe_item_locations || item.cafe_item_locations.length === 0) {
                    // Item has no location-specific data, so it's available everywhere
                    return true;
                }
                // Check if item has data for this specific location
                return item.cafe_item_locations.some(loc => 
                    loc.location_id === locationData.id && loc.is_available
                );
            });
        } else {
            // No location data available - show all items
            filteredItems = items;
        }

        // Get item IDs for add-ons/extras queries
        const itemIds = filteredItems.map(i => i.id);
        
        // Skip modifier groups for now - simplified version
        const itemModifierGroups = [];

        // Skip complex modifiers for now - the database doesn't have modifier_groups table
        // This is a simplified version that works with the current schema
        const modifiers = [];

        // Get add-ons for each item (including variations) - skip if no items
        let itemAddOns = [];
        if (itemIds.length > 0) {
            const { data: addOnsData, error: addOnsError } = await supabase
                .from('item_add_ons')
                .select('*')
                .in('item_id', itemIds)
                .eq('is_active', true);
            
            if (addOnsError) throw addOnsError;
            itemAddOns = addOnsData || [];
            
            // ALSO get variations regardless of active status
            const { data: variationsData, error: variationsError } = await supabase
                .from('item_add_ons')
                .select('*')
                .in('item_id', itemIds)
                .eq('category', 'variation');
            
            if (!variationsError && variationsData) {
                // Add variations that might not be active
                const variationIds = variationsData.map(v => v.id);
                const existingIds = itemAddOns.map(a => a.id);
                const newVariations = variationsData.filter(v => !existingIds.includes(v.id));
                itemAddOns = [...itemAddOns, ...newVariations];
            }
        }

        // Get extras for each item - skip if no items
        let itemExtras = [];
        if (itemIds.length > 0) {
            const { data: extrasData, error: extrasError } = await supabase
                .from('item_extras')
                .select('*')
                .in('item_id', itemIds)
                .eq('is_active', true);
            
            if (extrasError) throw extrasError;
            itemExtras = extrasData || [];
        }

        // Get modifier groups and modifiers
        const { data: allModifierGroups, error: modGroupError } = await supabase
            .from('cafe_modifier_groups')
            .select('*')
            .eq('is_active', true);
        
        const { data: allModifiers, error: modError } = await supabase
            .from('cafe_modifiers')
            .select('*')
            .eq('is_active', true);

        if (modGroupError) console.error('Error loading modifier groups:', modGroupError);
        if (modError) console.error('Error loading modifiers:', modError);

        // Get item-to-modifier-group assignments (with fallback for missing table)
        let itemModifierGroupLinks = [];
        if (itemIds.length > 0) {
            try {
                const { data: linkData, error: linkError } = await supabase
                    .from('cafe_item_modifier_groups')
                    .select('*')
                    .in('item_id', itemIds);
                
                if (linkError) {
                    console.error('Error loading item modifier group links:', linkError);
                    // If table doesn't exist or error, continue without modifier groups
                } else {
                    itemModifierGroupLinks = linkData || [];
                }
            } catch (err) {
                console.error('cafe_item_modifier_groups table might not exist:', err);
                // Continue without modifier groups
            }
        }

        // Transform the data for the frontend
        const transformedItems = filteredItems.map(item => {
            // Handle location-specific pricing
            let locationPriceData;
            if (hasLocationData && item.cafe_item_locations && item.cafe_item_locations.length > 0) {
                // Find the price data for the current location
                locationPriceData = item.cafe_item_locations.find(loc => loc.location_id === locationData.id);
                if (!locationPriceData) {
                    // If no specific location data, use the first one
                    locationPriceData = item.cafe_item_locations[0];
                }
            } else {
                // Use base item price if no location-specific pricing or no location data
                locationPriceData = {
                    price_cents: item.price_cents || 0,
                    is_available: true,
                    stock_on_hand: null,
                    sold_out: false
                };
            }
            const categoryIds = item.cafe_item_category_map.map(c => c.category_id);
            
            // Build modifier groups for this item
            const modifierGroups = {};
            
            // BRIDGE THE UUID→NAME GAP
            // Step 1: Get which group IDs are assigned to this item
            const assignedGroupIds = itemModifierGroupLinks
                ? itemModifierGroupLinks
                    .filter(link => link.item_id === item.id)
                    .map(link => link.modifier_group_id)
                : [];
            
            // Debug for Acai Bowl
            if (item.name.toLowerCase().includes('acai')) {
                console.log('[DEBUG] Acai Bowl filtering:', {
                    itemId: item.id,
                    totalLinks: itemModifierGroupLinks?.length || 0,
                    assignedGroupIds: assignedGroupIds,
                    assignedGroupIds_count: assignedGroupIds.length
                });
            }
            
            // Step 2: Convert group IDs to group names
            const assignedGroupNames = [];
            if (assignedGroupIds.length > 0 && allModifierGroups) {
                assignedGroupIds.forEach(groupId => {
                    const group = allModifierGroups.find(g => g.id === groupId);
                    if (group && group.name) {
                        assignedGroupNames.push(group.name);
                    }
                });
            }
            
            // Step 3: Build modifier groups
            if (allModifiers && allModifiers.length > 0) {
                const groupedModifiers = {};
                
                // Group modifiers by group_name
                allModifiers.forEach(mod => {
                    const groupName = mod.group_name || 'Other Options';
                    
                    // FILTER: Only include modifiers if this group is explicitly assigned
                    if (assignedGroupNames.length > 0 && assignedGroupNames.includes(groupName)) {
                        if (!groupedModifiers[groupName]) {
                            groupedModifiers[groupName] = [];
                        }
                        groupedModifiers[groupName].push({
                            id: mod.id,
                            name: mod.name,
                            price_cents: mod.price_delta_cents || 0
                        });
                    }
                });
                
                // Convert to the expected format
                Object.entries(groupedModifiers).forEach(([groupName, mods]) => {
                    // Find the actual group to get its properties
                    const actualGroup = allModifierGroups?.find(g => g.name === groupName);
                    
                    modifierGroups[groupName] = {
                        id: actualGroup?.id || groupName,
                        name: groupName,
                        description: actualGroup?.description || '',
                        is_required: actualGroup?.is_required || false,
                        max_selections: actualGroup?.max_selections || 10,
                        modifiers: mods
                    };
                });
            }

            // Get add-ons for this item
            const addOns = itemAddOns
                .filter(a => a.item_id === item.id)
                .map(a => ({
                    id: a.id,
                    name: a.name,
                    price_cents: a.price_cents,
                    category: a.category,
                    display_order: a.display_order
                }));

            // Get extras for this item
            const extras = itemExtras
                .filter(e => e.item_id === item.id)
                .map(e => ({
                    id: e.id,
                    name: e.name,
                    price_cents: e.price_cents,
                    display_order: e.display_order
                }));

            return {
                id: item.id,
                sku: item.sku,
                name: item.name,
                description: item.description,
                image_url: item.base_image_url,
                reporting_category: item.reporting_category,
                price_cents: locationPriceData.price_cents,
                is_available: locationPriceData.is_available && !locationPriceData.sold_out,
                stock_on_hand: locationPriceData.stock_on_hand,
                sold_out: locationPriceData.sold_out,
                category_ids: categoryIds,
                modifier_groups: modifierGroups,
                add_ons: addOns,
                extras: extras
            };
        }).filter(item => item.is_available);

        // Organize items by category
        const itemsByCategory = {};
        categories.forEach(cat => {
            itemsByCategory[cat.id] = {
                ...cat,
                items: transformedItems.filter(item => 
                    item.category_ids.includes(cat.id)
                )
            };
        });

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                location: locationData,
                categories: categories,
                items_by_category: itemsByCategory,
                all_items: transformedItems
            })
        };

    } catch (error) {
        console.error('Catalog error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ error: 'Failed to load catalog', details: error.message })
        };
    }
};