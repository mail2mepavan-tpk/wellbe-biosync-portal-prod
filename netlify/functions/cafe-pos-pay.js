// cafe-pos-pay.js - Process payment via Stripe
const { createClient } = require('@supabase/supabase-js');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const supabase = createClient(
    process.env.SUPABASE_URL,
    (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY)
);

// Process Stripe payment
async function processStripePayment(amount_cents, order_number, customer_email, payment_method_id) {
    try {
        // Create and confirm payment intent for café orders
        const paymentIntent = await stripe.paymentIntents.create({
            amount: amount_cents,
            currency: 'usd',
            description: `Be Well Café Order #${order_number}`,
            receipt_email: customer_email,
            payment_method: payment_method_id,
            confirm: true,
            return_url: 'https://bewelllifestylecenters.com/staff/cafe-pos.html',
            metadata: {
                order_number: order_number,
                source: 'cafe_pos'
            }
        });
        
        // Map Stripe status to our database status
        let dbStatus = 'unpaid';
        if (paymentIntent.status === 'succeeded') {
            dbStatus = 'paid';
        } else if (paymentIntent.status === 'requires_payment_method' || paymentIntent.status === 'requires_confirmation') {
            dbStatus = 'authorized';
        } else if (paymentIntent.status === 'processing') {
            dbStatus = 'authorized';
        }
        
        return {
            success: paymentIntent.status === 'succeeded',
            payment_id: paymentIntent.id,
            client_secret: paymentIntent.client_secret,
            status: dbStatus,
            stripe_status: paymentIntent.status,
            amount_paid_cents: amount_cents,
            timestamp: new Date().toISOString()
        };
    } catch (error) {
        console.error('Stripe payment error:', error);
        return {
            success: false,
            error: error.message,
            timestamp: new Date().toISOString()
        };
    }
}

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
        const body = JSON.parse(event.body || '{}');
        const { order_id, amount_cents, tip_cents = 0, payment_method_id } = body;

        console.log('Payment request:', { order_id, amount_cents, tip_cents });

        if (!order_id || !amount_cents || amount_cents <= 0) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Valid order_id and amount_cents required' })
            };
        }

        // Get order details
        const { data: order, error: orderError } = await supabase
            .from('cafe_orders')
            .select('*')
            .eq('id', order_id)
            .single();

        if (orderError || !order) {
            console.error('Order lookup error:', orderError);
            return {
                statusCode: 404,
                headers,
                body: JSON.stringify({ error: 'Order not found', details: orderError?.message })
            };
        }

        // Verify amount matches order total (with optional tip)
        const expectedAmount = order.total_cents + tip_cents;
        if (amount_cents !== expectedAmount) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    error: 'Amount mismatch',
                    expected: expectedAmount,
                    provided: amount_cents
                })
            };
        }

        // For now, let's just mark orders as paid without actual Stripe processing
        // TODO: Implement proper Stripe Elements integration
        const paymentResult = {
            success: true,
            payment_id: `mock_payment_${Date.now()}`,
            status: 'paid',
            amount_paid_cents: amount_cents,
            timestamp: new Date().toISOString()
        };

        if (!paymentResult.success) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    error: 'Payment failed',
                    details: paymentResult.error 
                })
            };
        }

        // Update order with payment info
        const { data: updatedOrder, error: updateError } = await supabase
            .from('cafe_orders')
            .update({
                payment_status: paymentResult.status,
                stripe_payment_id: paymentResult.payment_id,
                total_cents: amount_cents, // Update if tip was added
                updated_at: new Date().toISOString()
            })
            .eq('id', order_id)
            .select()
            .single();

        if (updateError) throw updateError;

        // Log audit
        await supabase
            .from('cafe_audit')
            .insert({
                user_info: event.headers['x-user-id'] || 'anonymous',
                route: 'cafe-pos-pay',
                payload_hash: order_id,
                action: `Processed payment for order ${order.order_number}: $${(amount_cents/100).toFixed(2)}`
            });

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                order: updatedOrder,
                payment: paymentResult
            })
        };

    } catch (error) {
        console.error('Payment error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ error: 'Payment processing failed', details: error.message })
        };
    }
};