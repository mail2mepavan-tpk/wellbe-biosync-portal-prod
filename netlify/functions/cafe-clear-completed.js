const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event, context) => {
    // Only allow POST requests
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type',
                'Access-Control-Allow-Methods': 'POST, OPTIONS'
            },
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    // Handle preflight requests
    if (event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type',
                'Access-Control-Allow-Methods': 'POST, OPTIONS'
            },
            body: ''
        };
    }

    try {
        // Initialize Supabase client
        let supabaseUrl, supabaseKey;
        
        // Try new config format first
        if (process.env.BEWELL_CONFIG) {
            try {
                const config = JSON.parse(process.env.BEWELL_CONFIG);
                supabaseUrl = config.supabase?.url;
                supabaseKey = config.supabase?.key;
                console.log('Using BEWELL_CONFIG for Supabase connection');
            } catch (parseError) {
                console.error('Error parsing BEWELL_CONFIG:', parseError);
            }
        }
        
        // Fallback to individual environment variables
        if (!supabaseUrl || !supabaseKey) {
            supabaseUrl = process.env.SUPABASE_URL;
            supabaseKey = process.env.SUPABASE_ANON_KEY;
            console.log('Using individual env vars for Supabase connection');
        }

        if (!supabaseUrl || !supabaseKey) {
            console.error('Missing Supabase configuration');
            console.error('SUPABASE_URL exists:', !!process.env.SUPABASE_URL);
            console.error('SUPABASE_ANON_KEY exists:', !!process.env.SUPABASE_ANON_KEY);
            console.error('BEWELL_CONFIG exists:', !!process.env.BEWELL_CONFIG);
            return {
                statusCode: 500,
                headers: {
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Headers': 'Content-Type'
                },
                body: JSON.stringify({ 
                    success: false, 
                    error: 'Database configuration missing',
                    debug: {
                        hasSupabaseUrl: !!process.env.SUPABASE_URL,
                        hasSupabaseKey: !!process.env.SUPABASE_ANON_KEY,
                        hasBewellConfig: !!process.env.BEWELL_CONFIG
                    }
                })
            };
        }

        const supabase = createClient(supabaseUrl, supabaseKey);

        // Parse request body with better error handling
        let requestData;
        try {
            requestData = JSON.parse(event.body || '{}');
        } catch (parseError) {
            console.error('Error parsing request body:', parseError);
            return {
                statusCode: 400,
                headers: {
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Headers': 'Content-Type'
                },
                body: JSON.stringify({ 
                    success: false, 
                    error: 'Invalid JSON in request body' 
                })
            };
        }

        const { location, auto_reset } = requestData;

        if (!location) {
            console.error('Location missing from request:', requestData);
            return {
                statusCode: 400,
                headers: {
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Headers': 'Content-Type'
                },
                body: JSON.stringify({ 
                    success: false, 
                    error: 'Location is required',
                    received: requestData
                })
            };
        }

        console.log(`Clearing completed orders for location: ${location}, auto_reset: ${auto_reset}`);

        // First, get the location_id for the specified location
        const { data: locationData, error: locationError } = await supabase
            .from('cafe_locations')
            .select('id, code, name')
            .eq('code', location.toUpperCase())
            .single();

        if (locationError || !locationData) {
            console.error('Error finding location:', locationError);
            return {
                statusCode: 400,
                headers: {
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Headers': 'Content-Type'
                },
                body: JSON.stringify({ 
                    success: false, 
                    error: 'Location not found',
                    details: locationError?.message || 'Invalid location code'
                })
            };
        }

        console.log(`Found location: ${locationData.name} (${locationData.code}) with ID: ${locationData.id}`);

        // Check if there are any completed orders to clear
        const { data: existingOrders, error: checkError } = await supabase
            .from('cafe_orders')
            .select('id, order_number')
            .eq('location_id', locationData.id)
            .eq('status', 'completed');

        if (checkError) {
            console.error('Error checking existing orders:', checkError);
            return {
                statusCode: 500,
                headers: {
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Headers': 'Content-Type'
                },
                body: JSON.stringify({ 
                    success: false, 
                    error: 'Failed to check existing orders',
                    details: checkError.message
                })
            };
        }

        console.log(`Found ${existingOrders?.length || 0} completed orders to clear`);

        // Delete all completed orders for this location
        const { data, error } = await supabase
            .from('cafe_orders')
            .delete()
            .eq('location_id', locationData.id)
            .eq('status', 'completed');

        if (error) {
            console.error('Error clearing completed orders:', error);
            return {
                statusCode: 500,
                headers: {
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Headers': 'Content-Type'
                },
                body: JSON.stringify({ 
                    success: false, 
                    error: 'Failed to clear completed orders',
                    details: error.message,
                    code: error.code
                })
            };
        }

        console.log(`Successfully cleared completed orders for ${location}`);

        return {
            statusCode: 200,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type'
            },
            body: JSON.stringify({ 
                success: true, 
                message: `Completed orders cleared for ${locationData.name}`,
                location: locationData.name,
                location_code: locationData.code,
                cleared_count: existingOrders?.length || 0,
                auto_reset: auto_reset || false
            })
        };

    } catch (error) {
        console.error('Function error:', error);
        return {
            statusCode: 500,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type'
            },
            body: JSON.stringify({ 
                success: false, 
                error: 'Internal server error',
                details: error.message,
                stack: error.stack
            })
        };
    }
};