// cafe-kitchen-orders.js - Get orders for kitchen display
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

    if (event.httpMethod !== 'GET') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { location, status } = event.queryStringParameters || {};
        
        // Get location ID if location is provided
        let locationFilter = {};
        if (location) {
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
            locationFilter.location_id = locationData.id;
        }

        // Determine which statuses to query based on status parameter
        let statusFilter;
        if (status === 'completed') {
            statusFilter = ['completed'];
        } else {
            // Default: get active orders for kitchen display
            statusFilter = ['placed', 'in_prep', 'ready'];
        }

        // Build query - CRITICAL FIX: Remove payment_status filter for completed orders
        let query = supabase
            .from('cafe_orders')
            .select(`
                *,
                cafe_order_items(*,
                    cafe_order_item_mods(*)
                ),
                cafe_locations(name, code)
            `)
            .in('status', statusFilter)
            .order('created_at', { ascending: status === 'completed' ? false : true });

        // Only apply payment status filter for active orders, not completed ones
        if (status !== 'completed') {
            query = query.in('payment_status', ['unpaid', 'paid', 'pending', 'processing']);
        }

        // Apply location filter at the database level to prevent cross-location order display
        if (location && locationFilter.location_id) {
            query = query.eq('location_id', locationFilter.location_id);
        }

        const { data: orders, error: ordersError } = await query;

        if (ordersError) throw ordersError;

        // Filter by location if specified
        const filteredOrders = location 
            ? orders.filter(order => order.cafe_locations?.code === location.toUpperCase())
            : orders;

        // Transform orders to match kitchen display format
        const transformedOrders = filteredOrders.map(order => ({
            ...order,
            order_number: order.order_number,
            customer_name: order.customer_name,
            status: order.status === 'placed' ? 'pending' : 
                    order.status === 'in_prep' ? 'preparing' : 
                    order.status,
            order_data: order, // Include full order data for kitchen display
            completed_at: order.status === 'completed' ? (order.completed_at || order.updated_at) : null
        }));

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                orders: transformedOrders,
                total: transformedOrders.length
            })
        };

    } catch (error) {
        console.error('Kitchen orders error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to load kitchen orders',
                details: error.message 
            })
        };
    }
};