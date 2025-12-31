// Separate handler for shop orders to keep webhook clean
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function processShopOrder(session) {
    console.log('=== PROCESSING SHOP ORDER ===');
    console.log('Session ID:', session.id);
    console.log('Session metadata:', session.metadata);
    
    try {
        // Check if this is a shop order (has cart_items metadata)
        if (!session.metadata?.cart_items) {
            console.log('Not a shop order - missing cart_items metadata');
            return false; // Not a shop order
        }

        const cartItems = JSON.parse(session.metadata.cart_items);
        const customerEmail = session.customer_details?.email || session.customer_email;
        const customerName = session.metadata?.customer_name || session.customer_details?.name;
        
        console.log('Cart items:', cartItems);
        console.log('Customer:', { email: customerEmail, name: customerName });

        // Create order in Supabase
        const orderData = {
            stripe_session_id: session.id,
            customer_email: customerEmail,
            customer_name: customerName,
            total_cents: session.amount_total,
            status: 'paid',
            is_member: session.metadata?.is_member === 'true',
            shipping_address: {
                address: session.metadata?.customer_address,
                phone: session.metadata?.customer_phone,
                notes: session.metadata?.order_notes
            }
        };

        console.log('Creating order:', orderData);

        const { data: order, error: orderError } = await supabase
            .from('orders')
            .insert(orderData)
            .select()
            .single();

        if (orderError) {
            console.error('Error creating order:', orderError);
            throw orderError;
        }

        console.log('Order created:', order);

        // Create order items
        const orderItems = cartItems.map(item => ({
            order_id: order.id,
            product_id: item.id,
            quantity: item.quantity,
            price_cents: item.price
        }));

        console.log('Creating order items:', orderItems);

        const { error: itemsError } = await supabase
            .from('order_items')
            .insert(orderItems);

        if (itemsError) {
            console.error('Error creating order items:', itemsError);
            throw itemsError;
        }

        // Update product inventory
        for (const item of cartItems) {
            const { error: inventoryError } = await supabase
                .from('products')
                .update({ 
                    inventory_count: supabase.raw('inventory_count - ?', [item.quantity])
                })
                .eq('id', item.id);

            if (inventoryError) {
                console.error('Error updating inventory for product:', item.id, inventoryError);
                // Don't throw here - inventory update is not critical for order completion
            }
        }

        console.log('Shop order processed successfully');
        return true; // Successfully processed as shop order

    } catch (error) {
        console.error('Error processing shop order:', error);
        throw error;
    }
}

module.exports = { processShopOrder };