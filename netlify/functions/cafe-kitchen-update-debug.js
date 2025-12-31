// cafe-kitchen-update-debug.js - Debug version with extensive logging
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
        console.log('=== CAFE KITCHEN UPDATE DEBUG ===');
        console.log('Environment variables check:');
        console.log('SUPABASE_URL exists:', !!process.env.SUPABASE_URL);
        console.log('SUPABASE_SERVICE_KEY exists:', !!(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY));
        
        console.log('Request body:', event.body);
        
        if (!event.body) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'No request body provided' })
            };
        }

        const body = JSON.parse(event.body);
        const { order_id, status, action } = body;
        
        console.log('Parsed body:', { order_id, status, action });

        if (!order_id) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'order_id required' })
            };
        }

        // Check if the order exists first
        console.log('Checking if order exists...');
        const { data: existingOrder, error: checkError } = await supabase
            .from('cafe_orders')
            .select('id, status, order_number')
            .eq('id', order_id)
            .single();

        if (checkError) {
            console.error('Error checking order existence:', checkError);
            return {
                statusCode: 404,
                headers,
                body: JSON.stringify({ 
                    error: 'Order not found',
                    details: checkError.message 
                })
            };
        }

        console.log('Found existing order:', existingOrder);

        // Handle delete action
        if (action === 'delete') {
            console.log('Attempting to delete order:', order_id);
            const { error: deleteError } = await supabase
                .from('cafe_orders')
                .delete()
                .eq('id', order_id);

            if (deleteError) {
                console.error('Delete error:', deleteError);
                return {
                    statusCode: 500,
                    headers,
                    body: JSON.stringify({ 
                        error: 'Failed to delete order',
                        details: deleteError.message 
                    })
                };
            }
            
            console.log('Order deleted successfully');
            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({
                    success: true,
                    message: 'Order deleted successfully'
                })
            };
        }

        // Handle status update
        if (!status) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'status required for status updates' })
            };
        }

        // Map kitchen statuses to order statuses
        const statusMapping = {
            'pending': 'placed',
            'preparing': 'in_prep', 
            'ready': 'ready',
            'completed': 'completed'
        };

        const validStatuses = ['pending', 'preparing', 'ready', 'completed'];
        if (!validStatuses.includes(status)) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    error: 'Invalid status', 
                    received: status,
                    valid: validStatuses 
                })
            };
        }

        const mappedStatus = statusMapping[status];
        console.log('Updating order status from', existingOrder.status, 'to', mappedStatus);

        // Update main order status directly
        const { data: updatedOrder, error: updateError } = await supabase
            .from('cafe_orders')
            .update({
                status: mappedStatus,
                updated_at: new Date().toISOString()
            })
            .eq('id', order_id)
            .select()
            .single();

        if (updateError) {
            console.error('Update error:', updateError);
            return {
                statusCode: 500,
                headers,
                body: JSON.stringify({ 
                    error: 'Failed to update order status',
                    details: updateError.message 
                })
            };
        }
        
        console.log('Order updated successfully:', updatedOrder);

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                message: `Order status updated to ${status}`,
                order: updatedOrder,
                debug: {
                    originalStatus: existingOrder.status,
                    newStatus: mappedStatus
                }
            })
        };

    } catch (error) {
        console.error('Kitchen update error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Internal server error',
                details: error.message,
                stack: error.stack
            })
        };
    }
};