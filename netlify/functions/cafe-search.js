// cafe-search.js - Search cafe items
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

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers };
    }

    if (event.httpMethod !== 'GET') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { q, location } = event.queryStringParameters || {};
        
        if (!q || !location) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Query (q) and location parameters required' })
            };
        }

        // Get location ID
        const { data: locationData, error: locationError } = await supabase
            .from('cafe_locations')
            .select('id')
            .eq('code', location.toUpperCase())
            .single();

        if (locationError || !locationData) {
            return {
                statusCode: 404,
                headers,
                body: JSON.stringify({ error: 'Location not found' })
            };
        }

        // Search items by name and description
        const searchTerm = `%${q.toLowerCase()}%`;
        
        const { data: items, error: searchError } = await supabase
            .from('cafe_items')
            .select(`
                *,
                cafe_item_locations!inner(
                    price_cents,
                    is_available,
                    sold_out
                ),
                cafe_categories!inner!cafe_item_category_map(
                    name
                )
            `)
            .eq('is_active', true)
            .eq('cafe_item_locations.location_id', locationData.id)
            .eq('cafe_item_locations.is_available', true)
            .or(`name.ilike.${searchTerm},description.ilike.${searchTerm}`);

        if (searchError) throw searchError;

        // Transform results
        const results = items.map(item => ({
            id: item.id,
            name: item.name,
            description: item.description,
            image_url: item.base_image_url,
            price_cents: item.cafe_item_locations[0].price_cents,
            is_available: item.cafe_item_locations[0].is_available && !item.cafe_item_locations[0].sold_out,
            categories: item.cafe_categories.map(c => c.name)
        })).filter(item => item.is_available);

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                query: q,
                location: location,
                results: results,
                count: results.length
            })
        };

    } catch (error) {
        console.error('Search error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ error: 'Search failed', details: error.message })
        };
    }
};