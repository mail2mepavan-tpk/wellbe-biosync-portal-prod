// cafe-pos-order-status.js - Update order status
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
        const { order_id, status } = body;

        const validStatuses = ['placed', 'in_prep', 'ready', 'completed', 'void'];
        if (!order_id || !status || !validStatuses.includes(status)) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    error: 'Valid order_id and status required',
                    valid_statuses: validStatuses 
                })
            };
        }

        // Update order status
        const { data: order, error: updateError } = await supabase
            .from('cafe_orders')
            .update({ 
                status: status,
                updated_at: new Date().toISOString()
            })
            .eq('id', order_id)
            .select()
            .single();

        if (updateError) {
            if (updateError.code === 'PGRST116') {
                return {
                    statusCode: 404,
                    headers,
                    body: JSON.stringify({ error: 'Order not found' })
                };
            }
            throw updateError;
        }

        // Log audit
        await supabase
            .from('cafe_audit')
            .insert({
                user_info: event.headers['x-user-id'] || 'anonymous',
                route: 'cafe-pos-order-status',
                payload_hash: order_id,
                action: `Updated order ${order.order_number} status to ${status}`
            });

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                order: order
            })
        };

    } catch (error) {
        console.error('Status update error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ error: 'Failed to update status', details: error.message })
        };
    }
};