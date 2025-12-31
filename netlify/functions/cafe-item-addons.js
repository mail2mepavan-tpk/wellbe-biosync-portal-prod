// Get add-ons and extras for a specific item
exports.handler = async (event, context) => {
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    try {
        const { createClient } = require('@supabase/supabase-js');
        const supabaseUrl = process.env.SUPABASE_URL;
        const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY;
        
        if (!supabaseUrl || !supabaseKey) {
            throw new Error('Missing Supabase configuration');
        }

        const supabase = createClient(supabaseUrl, supabaseKey);
        const { item_id } = event.queryStringParameters || {};

        if (!item_id) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'item_id is required' })
            };
        }

        // Get add-ons for the item
        const { data: addOns, error: addOnsError } = await supabase
            .from('item_add_ons')
            .select('*')
            .eq('item_id', item_id)
            .eq('is_active', true)
            .order('display_order');

        if (addOnsError) {
            console.error('Add-ons fetch error:', addOnsError);
            throw addOnsError;
        }

        // Get extras for the item
        const { data: extras, error: extrasError } = await supabase
            .from('item_extras')
            .select('*')
            .eq('item_id', item_id)
            .eq('is_active', true)
            .order('display_order');

        if (extrasError) {
            console.error('Extras fetch error:', extrasError);
            throw extrasError;
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                add_ons: addOns || [],
                extras: extras || [],
                total_add_ons: (addOns || []).length,
                total_extras: (extras || []).length
            })
        };

    } catch (error) {
        console.error('Function error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                error: 'Failed to fetch item add-ons and extras',
                details: error.message
            })
        };
    }
};