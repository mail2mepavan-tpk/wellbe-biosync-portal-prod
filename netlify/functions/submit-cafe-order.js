/**
 * Submit Café Order
 * Handles order submission and storage after successful payment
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
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers: cors };
    }

    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers: cors,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { 
            payment_intent_id, 
            items, 
            customer_type = 'kiosk', 
            location = 'cafe',
            customer_info = {},
            order_time 
        } = JSON.parse(event.body);

        if (!payment_intent_id || !items || !Array.isArray(items) || items.length === 0) {
            return {
                statusCode: 400,
                headers: cors,
                body: JSON.stringify({ error: 'Missing required order data' })
            };
        }

        // Calculate totals
        let subtotal = 0;
        items.forEach(item => {
            let itemTotal = item.basePrice || item.price_cents || 0;
            
            if (item.modifiers && Object.keys(item.modifiers).length > 0) {
                Object.values(item.modifiers).forEach(modifierGroup => {
                    if (Array.isArray(modifierGroup)) {
                        modifierGroup.forEach(modifier => {
                            itemTotal += modifier.price_cents || 0;
                        });
                    }
                });
            }
            
            subtotal += itemTotal * (item.quantity || 1);
        });

        const tax = Math.round(subtotal * 0.0825); // 8.25% tax
        const total = subtotal + tax;

        // Generate order number
        const now = new Date();
        const date = now.toISOString().slice(2, 10).replace(/-/g, ''); // YYMMDD
        const time = now.getHours().toString().padStart(2, '0') + 
                    now.getMinutes().toString().padStart(2, '0');
        const random = Math.floor(Math.random() * 100).toString().padStart(2, '0');
        const orderNumber = `CF${date}${time}${random}`;

        // Prepare order data
        const orderData = {
            order_number: orderNumber,
            payment_intent_id,
            customer_type,
            location,
            items: JSON.stringify(items),
            subtotal_cents: subtotal,
            tax_cents: tax,
            total_cents: total,
            status: 'confirmed',
            order_time: order_time || new Date().toISOString(),
            estimated_ready_time: new Date(Date.now() + (18 * 60 * 1000)).toISOString(), // 18 minutes from now
            customer_info: JSON.stringify(customer_info),
            created_at: new Date().toISOString()
        };

        // Insert order into database
        const { data: order, error: orderError } = await supabase
            .from('cafe_orders')
            .insert([orderData])
            .select()
            .single();

        if (orderError) {
            console.error('Database error:', orderError);
            
            // If table doesn't exist, create it
            if (orderError.code === '42P01') {
                await createCafeOrdersTable();
                // Retry insert
                const { data: retryOrder, error: retryError } = await supabase
                    .from('cafe_orders')
                    .insert([orderData])
                    .select()
                    .single();
                
                if (retryError) {
                    throw retryError;
                }
                order = retryOrder;
            } else {
                throw orderError;
            }
        }

        // Send order to kitchen display (if function exists)
        try {
            await fetch(`${process.env.URL}/.netlify/functions/update-kitchen-display`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    order_id: order.id,
                    order_number: orderNumber,
                    items: items,
                    status: 'new',
                    customer_type,
                    location
                })
            });
        } catch (kitchenError) {
            console.log('Kitchen display update failed (non-critical):', kitchenError.message);
            // Don't fail the order if kitchen display fails
        }

        // Log activity
        try {
            await supabase.from('activity_logs').insert([{
                activity_type: 'cafe_order',
                activity_description: `New café order #${orderNumber} - ${customer_type}`,
                metadata: {
                    order_id: order.id,
                    order_number: orderNumber,
                    total_cents: total,
                    items_count: items.length,
                    customer_type,
                    location
                },
                location,
                created_at: new Date().toISOString()
            }]);
        } catch (logError) {
            console.log('Activity logging failed (non-critical):', logError.message);
        }

        return {
            statusCode: 200,
            headers: cors,
            body: JSON.stringify({
                success: true,
                order: {
                    id: order.id,
                    order_number: orderNumber,
                    total_cents: total,
                    status: 'confirmed',
                    estimated_ready_time: orderData.estimated_ready_time
                }
            })
        };

    } catch (error) {
        console.error('Order submission error:', error);
        return {
            statusCode: 500,
            headers: cors,
            body: JSON.stringify({ 
                error: 'Failed to submit order',
                message: error.message 
            })
        };
    }
};

// Helper function to create cafe_orders table if it doesn't exist
async function createCafeOrdersTable() {
    try {
        // Note: This would typically be done via Supabase dashboard or migration
        // For now, we'll just log that the table needs to be created
        console.log('cafe_orders table needs to be created in Supabase');
        
        // The table should have these columns:
        // - id (uuid, primary key)
        // - order_number (text, unique)
        // - payment_intent_id (text)
        // - customer_type (text)
        // - location (text)
        // - items (jsonb)
        // - subtotal_cents (integer)
        // - tax_cents (integer)
        // - total_cents (integer)
        // - status (text)
        // - order_time (timestamptz)
        // - estimated_ready_time (timestamptz)
        // - actual_ready_time (timestamptz)
        // - customer_info (jsonb)
        // - special_instructions (text)
        // - created_at (timestamptz)
        // - updated_at (timestamptz)
        
    } catch (error) {
        console.error('Failed to create cafe_orders table:', error);
    }
}