/**
 * Create Cafe Checkout Session
 * 
 * This creates a Stripe Checkout session for cafe orders, similar to how the shop works.
 * This avoids the Payment Intent cross-key issues entirely.
 */

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY_CAFE);
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
);

exports.handler = async (event) => {
    const headers = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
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
        const { order_id, success_url, cancel_url } = JSON.parse(event.body);

        if (!order_id) {
            throw new Error('Order ID is required');
        }

        // Get order details
        const { data: order, error: orderError } = await supabase
            .from('cafe_orders')
            .select('*, cafe_order_items(*)')
            .eq('id', order_id)
            .single();

        if (orderError || !order) {
            throw new Error('Order not found');
        }

        // Create line items for Stripe Checkout
        const lineItems = order.cafe_order_items.map(item => ({
            price_data: {
                currency: 'usd',
                product_data: {
                    name: item.item_name_snapshot,
                    description: item.modifiers?.length > 0 
                        ? `With: ${item.modifiers.map(m => m.modifier_name_snapshot).join(', ')}`
                        : undefined
                },
                unit_amount: Math.round(item.line_total_cents / item.quantity)
            },
            quantity: item.quantity
        }));

        // Add tax as a line item if present
        if (order.tax_cents > 0) {
            lineItems.push({
                price_data: {
                    currency: 'usd',
                    product_data: {
                        name: 'Tax',
                        description: 'Sales Tax'
                    },
                    unit_amount: order.tax_cents
                },
                quantity: 1
            });
        }

        // Create Stripe Checkout session
        const session = await stripe.checkout.sessions.create({
            payment_method_types: ['card'],
            line_items: lineItems,
            mode: 'payment',
            success_url: success_url || `${process.env.URL || 'https://bewelllifestylecenters.com'}/cafe-success?order_id=${order_id}&session_id={CHECKOUT_SESSION_ID}`,
            cancel_url: cancel_url || `${process.env.URL || 'https://bewelllifestylecenters.com'}/cafe-cancel?order_id=${order_id}`,
            metadata: {
                order_id: order_id,
                order_number: order.order_number,
                location: order.location_id,
                source: 'cafe_checkout'
            },
            payment_intent_data: {
                metadata: {
                    order_id: order_id,
                    order_number: order.order_number
                }
            },
            expires_at: Math.floor(Date.now() / 1000) + (30 * 60) // 30 minutes
        });

        // Update order with session ID
        await supabase
            .from('cafe_orders')
            .update({ 
                stripe_session_id: session.id,
                payment_status: 'pending'
            })
            .eq('id', order_id);

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                url: session.url,
                session_id: session.id
            })
        };

    } catch (error) {
        console.error('Checkout session error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                success: false,
                error: error.message
            })
        };
    }
};