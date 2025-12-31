// cafe-pos-payment-intent-web.js
// This function creates payment intents specifically for web-based payments (manual card entry)
// as opposed to Terminal-based payments

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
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
        const { order_id, amount_cents, customer_name, metadata = {} } = JSON.parse(event.body);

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

        // Create payment intent specifically for web Elements
        // Use explicit payment method types instead of automatic
        const paymentIntent = await stripe.paymentIntents.create({
            amount: amount_cents,
            currency: 'usd',
            payment_method_types: ['card'], // Explicitly set for card payments only
            metadata: {
                order_id: order_id,
                source: 'cafe_kiosk_web',
                ...metadata
            },
            description: customer_name ? `Order for ${customer_name}` : 'Cafe order'
        });

        // Update order with payment intent ID
        const supabase = createClient(supabaseUrl, supabaseKey);
        
        const { error: updateError } = await supabase
            .from('cafe_orders')
            .update({ 
                payment_intent_id: paymentIntent.id,
                payment_method: 'manual_entry',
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
                    payment_method_types: paymentIntent.payment_method_types
                }
            })
        };

    } catch (error) {
        console.error('Payment intent creation error:', error);
        
        // More detailed error response for debugging
        let errorMessage = error.message || 'Failed to create payment intent';
        let errorCode = error.code || 'unknown_error';
        
        // Check for specific Stripe errors
        if (error.type === 'StripeAuthenticationError') {
            errorMessage = 'Authentication failed. Please check Stripe API keys.';
            errorCode = 'auth_error';
        } else if (error.type === 'StripeInvalidRequestError') {
            errorMessage = 'Invalid request to Stripe. ' + error.message;
            errorCode = 'invalid_request';
        }
        
        return {
            statusCode: error.statusCode || 500,
            headers: { 
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({ 
                success: false, 
                error: errorMessage,
                error_code: errorCode,
                error_type: error.type || 'unknown'
            })
        };
    }
};