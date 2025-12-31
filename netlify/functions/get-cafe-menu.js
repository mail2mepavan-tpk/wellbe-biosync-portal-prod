const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

exports.handler = async (event, context) => {
    // CORS headers
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, OPTIONS'
    };

    if (event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers,
            body: ''
        };
    }

    if (event.httpMethod !== 'GET') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const location = event.queryStringParameters?.location;
        
        if (!location) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Location parameter required' })
            };
        }

        const supabase = createClient(supabaseUrl, supabaseKey);
        
        // First get the location ID
        let locationQuery = supabase
            .from('cafe_locations')
            .select('id, code')
            .limit(1);

        // Handle Berkley/Berkeley spelling variations
        if (location === 'BERKLEY') {
            locationQuery = locationQuery.or('code.eq.BERKLEY,code.eq.BERKELEY');
        } else {
            locationQuery = locationQuery.eq('code', location);
        }

        const { data: locationData, error: locationError } = await locationQuery;
        
        if (locationError) throw locationError;
        if (!locationData || locationData.length === 0) {
            throw new Error(`Location ${location} not found`);
        }

        const locationId = locationData[0].id;

        // Now get items for this location with pricing
        const { data, error } = await supabase
            .from('cafe_items')
            .select(`
                *,
                cafe_item_locations!inner(
                    price_cents,
                    is_available,
                    stock_on_hand,
                    sold_out
                )
            `)
            .eq('cafe_item_locations.location_id', locationId)
            .eq('cafe_item_locations.is_available', true)
            .order('reporting_category', { ascending: true })
            .order('name', { ascending: true });

        if (error) throw error;

        return {
            statusCode: 200,
            headers: {
                ...headers,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                success: true,
                items: data || []
            })
        };

    } catch (error) {
        console.error('Get cafe menu error:', error);
        return {
            statusCode: 500,
            headers: {
                ...headers,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                success: false,
                error: error.message || 'Failed to fetch menu items'
            })
        };
    }
};