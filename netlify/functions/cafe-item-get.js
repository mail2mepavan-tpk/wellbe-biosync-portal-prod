// cafe-item-get.js - Get individual item with all data for editing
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
        const { id } = event.queryStringParameters || {};
        
        if (!id) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Item ID parameter required' })
            };
        }

        // Get item with all data
        const { data: item, error: itemError } = await supabase
            .from('cafe_items')
            .select(`
                *,
                cafe_item_locations(
                    location_id,
                    price_cents,
                    is_available,
                    stock_on_hand,
                    sold_out,
                    cafe_locations(code, name)
                ),
                cafe_item_category_map(
                    category_id,
                    cafe_categories(id, name)
                )
            `)
            .eq('id', id)
            .single();

        if (itemError || !item) {
            return {
                statusCode: 404,
                headers,
                body: JSON.stringify({ error: 'Item not found' })
            };
        }

        // Transform the data for editing
        const comprehensiveData = item.comprehensive_data || {};
        const locations = item.cafe_item_locations.map(loc => loc.cafe_locations.code);
        const categories = item.cafe_item_category_map.map(cat => cat.cafe_categories.name);
        const locationData = item.cafe_item_locations[0]; // Use first location for price

        const transformedItem = {
            id: item.id,
            name: item.name,
            description: item.description,
            sku: item.sku,
            image_url: item.base_image_url, // Map to expected field name
            base_image_url: item.base_image_url, // Keep original too
            category: categories[0] || item.reporting_category,
            price_cents: locationData ? locationData.price_cents : 0,
            
            // Comprehensive data from JSON field
            allergens: comprehensiveData.allergens || '',
            nutrition_info: comprehensiveData.nutrition_info || '',
            ingredients: comprehensiveData.ingredients || '',
            prep_time: comprehensiveData.prep_time || '',
            prep_instructions: comprehensiveData.prep_instructions || '',
            allow_modifications: comprehensiveData.allow_modifications !== false,
            daily_special: comprehensiveData.daily_special || false,
            sold_out_message: comprehensiveData.sold_out_message || '',
            track_inventory: comprehensiveData.track_inventory || false,
            current_stock: comprehensiveData.current_stock || 0,
            available_locations: comprehensiveData.available_locations || locations,
            
            // Additional metadata
            is_available: locationData ? locationData.is_available : true,
            reporting_category: item.reporting_category
        };

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                item: transformedItem
            })
        };

    } catch (error) {
        console.error('Get item error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to get item',
                details: error.message 
            })
        };
    }
};