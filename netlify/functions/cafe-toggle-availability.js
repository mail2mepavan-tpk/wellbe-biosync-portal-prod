// cafe-toggle-availability.js - Toggle item availability
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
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

    if (event.httpMethod !== 'PATCH') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const body = JSON.parse(event.body);
        const { item_id, location_id, sold_out, is_available } = body;

        if (!item_id || !location_id) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'item_id and location_id required' })
            };
        }

        // Build update object
        const updates = {};
        if (sold_out !== undefined) updates.sold_out = sold_out;
        if (is_available !== undefined) updates.is_available = is_available;

        if (Object.keys(updates).length === 0) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'No updates provided' })
            };
        }

        // Update item availability
        const { data, error } = await supabase
            .from('cafe_item_locations')
            .update(updates)
            .eq('item_id', item_id)
            .eq('location_id', location_id)
            .select()
            .single();

        if (error) {
            if (error.code === 'PGRST116') {
                return {
                    statusCode: 404,
                    headers,
                    body: JSON.stringify({ error: 'Item/location combination not found' })
                };
            }
            throw error;
        }

        // Log audit
        await supabase
            .from('cafe_audit')
            .insert({
                user_info: event.headers['x-user-id'] || 'anonymous',
                route: 'cafe-toggle-availability',
                payload_hash: `${item_id}-${location_id}`,
                action: `Updated availability: sold_out=${data.sold_out}, is_available=${data.is_available}`
            });

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                data: data
            })
        };

    } catch (error) {
        console.error('Availability update error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ error: 'Failed to update availability', details: error.message })
        };
    }
};