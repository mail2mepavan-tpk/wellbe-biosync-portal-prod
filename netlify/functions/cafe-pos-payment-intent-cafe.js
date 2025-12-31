// cafe-pos-payment-intent-cafe.js
// This function creates payment intents using the CAFE-SPECIFIC Stripe account
// This should resolve the API key mismatch issue

// Use the cafe-specific key if available, otherwise fall back to main
const stripeKey = process.env.STRIPE_SECRET_KEY_CAFE || process.env.STRIPE_SECRET_KEY;
const stripe = require('stripe')(stripeKey);
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

exports.handler = async (event, context) => {
    // CORS headers
    if (event.httpMethod === 'OPTIONS') {
        return {
            statusCode: 200,
            headers: {
                'Access-Control-Allow-Origin': '*',
                'Access-Control-Allow-Headers': 'Content-Type',
                'Access-Control-Allow-Methods': 'POST, OPTIONS'
            },
            body: ''
        };
    }

    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { order_id, amount_cents, customer_name, metadata = {}, payment_method } = JSON.parse(event.body);

        if (!order_id || !amount_cents) {
            return {
                statusCode: 400,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    success: false, 
                    error: 'Missing required fields: order_id, amount_cents' 
                })
            };
        }

        // Log which key we're using (for debugging)
        console.log('Using Stripe key:', stripeKey.substring(0, 20) + '...');
        console.log('Payment method:', payment_method);

        let paymentIntentParams = {
            amount: amount_cents,
            currency: 'usd',
            metadata: {
                order_id: order_id,
                source: 'cafe_kiosk',
                ...metadata
            },
            description: customer_name ? `Order for ${customer_name}` : 'Cafe order'
        };

        // Configure based on payment method
        if (payment_method === 'manual' || payment_method === 'web') {
            // For web/manual entry, use explicit payment method types
            paymentIntentParams.payment_method_types = ['card'];
        } else {
            // For terminal or other methods, use automatic
            paymentIntentParams.automatic_payment_methods = {
                enabled: true
            };
        }

        // Create payment intent
        const paymentIntent = await stripe.paymentIntents.create(paymentIntentParams);

        // Update order with payment intent ID
        const supabase = createClient(supabaseUrl, supabaseKey);
        
        const { error: updateError } = await supabase
            .from('cafe_orders')
            .update({ 
                payment_intent_id: paymentIntent.id,
                payment_method: payment_method || 'terminal',
                updated_at: new Date().toISOString()
            })
            .eq('id', order_id);

        if (updateError) {
            console.error('Failed to update order with payment intent ID:', updateError);
        }

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({ 
                success: true,
                payment: {
                    client_secret: paymentIntent.client_secret,
                    payment_intent_id: paymentIntent.id,
                    amount: paymentIntent.amount,
                    status: paymentIntent.status,
                    payment_method_types: paymentIntent.payment_method_types || ['card'],
                    stripe_account: paymentIntent.id.split('_')[1] // Extract account ID for debugging
                }
            })
        };

    } catch (error) {
        console.error('Payment intent creation error:', error);
        
        return {
            statusCode: error.statusCode || 500,
            headers: { 
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({ 
                success: false, 
                error: error.message || 'Failed to create payment intent',
                error_code: error.code || 'unknown_error',
                error_type: error.type || 'unknown',
                stripe_account: stripeKey ? stripeKey.substring(0, 20) + '...' : 'not configured'
            })
        };
    }
};