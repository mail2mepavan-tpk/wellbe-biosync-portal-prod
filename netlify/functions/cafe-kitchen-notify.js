// cafe-kitchen-notify.js - Notify kitchen display of paid orders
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

    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const body = JSON.parse(event.body);
        const { order_id, order_number, status } = body;

        if (!order_id || !status) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'order_id and status required' })
            };
        }

        // Get order details for kitchen display
        const { data: updatedOrder, error: updateError } = await supabase
            .from('cafe_orders')
            .select(`
                *,
                cafe_order_items(
                    *,
                    cafe_order_item_mods(*)
                ),
                cafe_locations(name, code)
            `)
            .eq('id', order_id)
            .single();

        if (updateError) throw updateError;

        // Kitchen display now reads directly from cafe_orders table
        // No need to insert into separate kitchen table
        console.log('Order ready for kitchen display:', updatedOrder.order_number);

        // Try to log audit (optional)
        try {
            await supabase
                .from('cafe_audit')
                .insert({
                    user_info: event.headers['x-user-id'] || 'system',
                    route: 'cafe-kitchen-notify',
                    payload_hash: order_id,
                    action: `Sent order ${order_number || updatedOrder.order_number} to kitchen display`
                });
        } catch (auditError) {
            console.warn('Audit log failed:', auditError.message);
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                message: 'Order sent to kitchen',
                order: updatedOrder
            })
        };

    } catch (error) {
        console.error('Kitchen notification error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to notify kitchen',
                details: error.message 
            })
        };
    }
};