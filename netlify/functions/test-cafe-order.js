// Simple test for cafe order creation
const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
    const headers = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*'
    };

    if (event.httpMethod !== 'GET') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    const results = {
        supabase_config: {},
        location_test: {},
        item_test: {},
        order_test: {}
    };

    try {
        // Check Supabase configuration
        const supabaseUrl = process.env.SUPABASE_URL;
        const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
        
        results.supabase_config = {
            has_url: !!supabaseUrl,
            has_key: !!supabaseKey,
            key_type: process.env.SUPABASE_SERVICE_ROLE_KEY ? 'SERVICE_ROLE_KEY' : 
                       process.env.SUPABASE_SERVICE_KEY ? 'SERVICE_KEY' : 'NONE'
        };

        if (!supabaseUrl || !supabaseKey) {
            throw new Error('Missing Supabase configuration');
        }

        const supabase = createClient(supabaseUrl, supabaseKey);

        // Test 1: Get locations
        const { data: locations, error: locError } = await supabase
            .from('cafe_locations')
            .select('id, name, code')
            .limit(3);

        results.location_test = {
            success: !locError,
            count: locations?.length || 0,
            locations: locations || [],
            error: locError?.message
        };

        // Test 2: Get a sample item
        if (locations && locations.length > 0) {
            const { data: items, error: itemError } = await supabase
                .from('cafe_items')
                .select(`
                    id,
                    name,
                    cafe_item_locations!inner(
                        price_cents,
                        location_id
                    )
                `)
                .eq('cafe_item_locations.location_id', locations[0].id)
                .limit(1);

            results.item_test = {
                success: !itemError,
                items: items || [],
                error: itemError?.message
            };
        }

        // Test 3: Try to create a minimal order
        const testOrder = {
            location_id: 'c2d861c9-7a53-4c9f-af92-47f6ae259ad3', // Birmingham
            channel: 'test',
            status: 'placed',
            service_type: 'for_here',
            preparation_time: 'now',
            customer_name: 'Test',
            customer_phone: null,
            subtotal_cents: 100,
            tax_cents: 8,
            total_cents: 108,
            order_number: 'TEST-' + Date.now()
        };

        const { data: order, error: orderError } = await supabase
            .from('cafe_orders')
            .insert(testOrder)
            .select()
            .single();

        results.order_test = {
            success: !orderError,
            order_id: order?.id,
            error: orderError?.message,
            error_details: orderError
        };

        // Clean up test order if created
        if (order?.id) {
            await supabase
                .from('cafe_orders')
                .delete()
                .eq('id', order.id);
        }

    } catch (error) {
        results.error = error.message;
    }

    return {
        statusCode: 200,
        headers,
        body: JSON.stringify(results, null, 2)
    };
};