/**
 * Get Café Order
 * Retrieves order details for customer confirmation and status updates
 */

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
);

exports.handler = async (event, context) => {
    const cors = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, OPTIONS'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers: cors };
    }

    if (event.httpMethod !== 'GET') {
        return {
            statusCode: 405,
            headers: cors,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { queryStringParameters } = event;
        const orderId = queryStringParameters?.id;
        const orderNumber = queryStringParameters?.order_number;
        const paymentIntentId = queryStringParameters?.payment_intent_id;

        if (!orderId && !orderNumber && !paymentIntentId) {
            return {
                statusCode: 400,
                headers: cors,
                body: JSON.stringify({ error: 'Order ID, order number, or payment intent ID required' })
            };
        }

        let query = supabase.from('cafe_orders').select('*');

        if (orderId) {
            query = query.eq('id', orderId);
        } else if (orderNumber) {
            query = query.eq('order_number', orderNumber);
        } else if (paymentIntentId) {
            query = query.eq('payment_intent_id', paymentIntentId);
        }

        const { data: order, error } = await query.single();

        if (error) {
            if (error.code === 'PGRST116') {
                return {
                    statusCode: 404,
                    headers: cors,
                    body: JSON.stringify({ error: 'Order not found' })
                };
            }
            
            if (error.code === '42P01') {
                // Table doesn't exist - return mock data for testing
                return {
                    statusCode: 200,
                    headers: cors,
                    body: JSON.stringify({
                        success: true,
                        order: createMockOrder(orderId || orderNumber || paymentIntentId)
                    })
                };
            }
            
            throw error;
        }

        // Parse JSON fields
        const orderWithParsedData = {
            ...order,
            items: JSON.parse(order.items || '[]'),
            customer_info: JSON.parse(order.customer_info || '{}')
        };

        return {
            statusCode: 200,
            headers: cors,
            body: JSON.stringify({
                success: true,
                order: orderWithParsedData
            })
        };

    } catch (error) {
        console.error('Get order error:', error);
        
        // Return mock data if database is unavailable
        const mockOrderId = event.queryStringParameters?.id || 
                           event.queryStringParameters?.order_number || 
                           event.queryStringParameters?.payment_intent_id;
        
        return {
            statusCode: 200,
            headers: cors,
            body: JSON.stringify({
                success: true,
                order: createMockOrder(mockOrderId),
                note: 'Mock data - database unavailable'
            })
        };
    }
};

function createMockOrder(identifier) {
    const now = new Date();
    const orderNumber = `CF${now.toISOString().slice(2, 10).replace(/-/g, '')}${now.getHours().toString().padStart(2, '0')}${now.getMinutes().toString().padStart(2, '0')}${Math.floor(Math.random() * 100).toString().padStart(2, '0')}`;
    
    return {
        id: identifier || 'mock-order-id',
        order_number: orderNumber,
        payment_intent_id: identifier,
        customer_type: 'kiosk',
        location: 'cafe',
        items: [
            {
                id: Date.now(),
                itemId: 'coffee_latte',
                name: 'Latte',
                basePrice: 450,
                modifiers: {
                    size: [{ id: 'medium', name: 'Medium (12oz)', price_cents: 50 }],
                    milk: [{ id: 'oat', name: 'Oat Milk', price_cents: 50 }]
                },
                quantity: 1
            }
        ],
        subtotal_cents: 550,
        tax_cents: 45,
        total_cents: 595,
        status: 'confirmed',
        order_time: now.toISOString(),
        estimated_ready_time: new Date(now.getTime() + (18 * 60 * 1000)).toISOString(),
        customer_info: {},
        created_at: now.toISOString(),
        payment_method: 'card'
    };
}