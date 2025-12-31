// cafe-kitchen-update.js - Update order status in kitchen display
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
        console.log('Request body:', event.body);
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

        // Handle delete action
        if (action === 'delete') {
            console.log('Attempting to delete order:', order_id);
            const { error: deleteError } = await supabase
                .from('cafe_orders')
                .delete()
                .eq('id', order_id);

            if (deleteError) {
                console.error('Delete error:', deleteError);
                throw deleteError;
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
                body: JSON.stringify({ error: 'Invalid status' })
            };
        }

        // Prepare update data
        const updateData = {
            status: statusMapping[status],
            updated_at: new Date().toISOString()
        };

        // CRITICAL FIX: Set completed_at when status is completed
        if (status === 'completed') {
            updateData.completed_at = new Date().toISOString();
        }

        // Update main order status
        console.log('Attempting to update order:', order_id, 'to status:', statusMapping[status], 'with data:', updateData);
        const { data: updatedOrder, error: updateError } = await supabase
            .from('cafe_orders')
            .update(updateData)
            .eq('id', order_id)
            .select()
            .single();

        if (updateError) {
            console.error('Update error:', updateError);
            throw updateError;
        }
        console.log('Order updated successfully:', updatedOrder);

        // Try to log audit (optional)
        try {
            await supabase
                .from('cafe_audit')
                .insert({
                    user_info: event.headers['x-user-id'] || 'kitchen',
                    route: 'cafe-kitchen-update',
                    payload_hash: order_id,
                    action: `Updated order ${updatedOrder?.order_number || 'unknown'} status to ${status}`
                });
        } catch (auditError) {
            console.warn('Audit log failed:', auditError.message);
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                message: `Order status updated to ${status}`,
                order: updatedOrder
            })
        };

    } catch (error) {
        console.error('Kitchen update error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to update order status',
                details: error.message 
            })
        };
    }
};