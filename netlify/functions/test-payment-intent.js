/**
 * Test Payment Intent Creation
 * Simple test endpoint to verify Stripe configuration
 */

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
        const requestData = JSON.parse(event.body);
        
        // Log what we received
        console.log('Test endpoint received:', {
            amount: requestData.amount,
            hasStripeKey: !!process.env.STRIPE_SECRET_KEY,
            stripeKeyPrefix: process.env.STRIPE_SECRET_KEY ? process.env.STRIPE_SECRET_KEY.substring(0, 7) : 'missing'
        });

        // Check if Stripe key exists
        if (!process.env.STRIPE_SECRET_KEY) {
            return {
                statusCode: 500,
                headers: cors,
                body: JSON.stringify({ 
                    error: 'Stripe configuration missing',
                    details: 'STRIPE_SECRET_KEY environment variable not set'
                })
            };
        }

        // Try to initialize Stripe
        let stripe;
        try {
            stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
        } catch (stripeError) {
            return {
                statusCode: 500,
                headers: cors,
                body: JSON.stringify({ 
                    error: 'Failed to initialize Stripe',
                    details: stripeError.message
                })
            };
        }

        // Try to create a simple payment intent
        const paymentIntent = await stripe.paymentIntents.create({
            amount: 1000, // Fixed $10.00 for testing
            currency: 'usd',
            payment_method_types: ['card']
        });

        return {
            statusCode: 200,
            headers: cors,
            body: JSON.stringify({
                success: true,
                client_secret: paymentIntent.client_secret,
                payment_intent_id: paymentIntent.id,
                amount: paymentIntent.amount,
                test_details: {
                    stripe_initialized: true,
                    payment_intent_created: true
                }
            })
        };

    } catch (error) {
        console.error('Test payment intent error:', error);

        return {
            statusCode: 500,
            headers: cors,
            body: JSON.stringify({ 
                error: 'Test failed',
                message: error.message,
                type: error.type || 'unknown'
            })
        };
    }
};