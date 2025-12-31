// cafe-orders-list.js - List orders for kitchen monitor and POS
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
        const { location, status, limit = 50 } = event.queryStringParameters || {};

        // Build query
        let query = supabase
            .from('cafe_orders')
            .select(`
                *,
                cafe_locations!inner(
                    code,
                    name
                ),
                cafe_order_items(
                    *,
                    cafe_items(
                        name,
                        description
                    ),
                    cafe_order_item_mods(
                        *,
                        cafe_modifiers(
                            name,
                            group_name
                        )
                    )
                )
            `)
            .order('created_at', { ascending: true })
            .limit(limit);

        // Filter by location
        if (location) {
            query = query.eq('cafe_locations.code', location.toUpperCase());
        }

        // Filter by status
        if (status) {
            if (status === 'active') {
                query = query.in('status', ['placed', 'in_prep', 'ready']);
            } else {
                query = query.eq('status', status);
            }
        }

        const { data: orders, error } = await query;

        if (error) throw error;

        // Transform orders for easier consumption
        const transformedOrders = orders.map(order => ({
            id: order.id,
            order_number: order.order_number,
            status: order.status,
            payment_status: order.payment_status,
            customer_name: order.customer_name,
            customer_phone: order.customer_phone,
            notes: order.notes,
            location: order.cafe_locations,
            subtotal_cents: order.subtotal_cents,
            tax_cents: order.tax_cents,
            total_cents: order.total_cents,
            created_at: order.created_at,
            updated_at: order.updated_at,
            items: order.cafe_order_items.map(item => ({
                id: item.id,
                name: item.cafe_items?.name || item.item_name_snapshot,
                quantity: item.quantity,
                unit_price_cents: item.unit_price_cents,
                line_total_cents: item.line_total_cents,
                modifiers: item.cafe_order_item_mods.map(mod => 
                    mod.cafe_modifiers?.name || mod.modifier_name_snapshot
                )
            }))
        }));

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                orders: transformedOrders,
                count: transformedOrders.length
            })
        };

    } catch (error) {
        console.error('Orders list error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ error: 'Failed to load orders', details: error.message })
        };
    }
};