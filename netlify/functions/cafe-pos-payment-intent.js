const { getStripeForLocation, parseLocation } = require('./utils/stripe-location-config');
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
        const body = JSON.parse(event.body);
        const { order_id, amount_cents, customer_name, metadata = {}, location } = body;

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

        // Get location-specific Stripe instance
        const detectedLocation = location || parseLocation(body, event.headers);
        const stripe = getStripeForLocation(detectedLocation);
        
        console.log(`Creating payment intent for ${detectedLocation} location`);

        // Create payment intent with location-specific account
        const paymentIntent = await stripe.paymentIntents.create({
            amount: amount_cents,
            currency: 'usd',
            automatic_payment_methods: {
                enabled: true,
            },
            metadata: {
                order_id: order_id,
                location: detectedLocation,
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
                    status: paymentIntent.status
                }
            })
        };

    } catch (error) {
        console.error('Payment intent creation error:', error);
        return {
            statusCode: 500,
            headers: { 
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({ 
                success: false, 
                error: error.message || 'Failed to create payment intent' 
            })
        };
    }
};