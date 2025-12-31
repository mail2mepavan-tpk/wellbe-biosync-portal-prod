/**
 * Create Payment Intent for Café Orders
 * Handles Stripe payment intent creation for customer orders
 */

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

exports.handler = async (event, context) => {
    console.log('Create payment intent function called:', {
        method: event.httpMethod,
        hasBody: !!event.body,
        bodyLength: event.body?.length || 0
    });
    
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
        let requestBody;
        try {
            requestBody = JSON.parse(event.body || '{}');
        } catch (parseError) {
            console.error('Failed to parse request body:', parseError);
            return {
                statusCode: 400,
                headers: cors,
                body: JSON.stringify({ error: 'Invalid request body' })
            };
        }
        
        const { amount, currency = 'usd', payment_method_types = ['card'], metadata = {} } = requestBody;

        if (!amount || amount < 50) { // Minimum $0.50
            return {
                statusCode: 400,
                headers: cors,
                body: JSON.stringify({ error: 'Invalid amount' })
            };
        }

        // Create payment intent
        const paymentIntent = await stripe.paymentIntents.create({
            amount: Math.round(amount), // Ensure integer
            currency,
            automatic_payment_methods: {
                enabled: true,
            },
            metadata: {
                source: 'be_well_cafe',
                ...metadata
            },
            description: 'Be Well Café Order'
        });

        return {
            statusCode: 200,
            headers: cors,
            body: JSON.stringify({
                client_secret: paymentIntent.client_secret,
                payment_intent_id: paymentIntent.id
            })
        };

    } catch (error) {
        console.error('Payment intent creation error:', {
            message: error.message,
            type: error.type,
            stack: error.stack,
            hasStripeKey: !!process.env.STRIPE_SECRET_KEY
        });

        // Handle specific Stripe errors
        if (error.type === 'StripeCardError') {
            return {
                statusCode: 400,
                headers: cors,
                body: JSON.stringify({ 
                    error: 'Your card was declined.',
                    decline_code: error.decline_code 
                })
            };
        }

        if (error.type === 'StripeRateLimitError') {
            return {
                statusCode: 429,
                headers: cors,
                body: JSON.stringify({ error: 'Too many requests. Please try again later.' })
            };
        }

        if (error.type === 'StripeInvalidRequestError') {
            return {
                statusCode: 400,
                headers: cors,
                body: JSON.stringify({ error: 'Invalid request parameters.' })
            };
        }

        if (error.type === 'StripeAPIError') {
            return {
                statusCode: 500,
                headers: cors,
                body: JSON.stringify({ error: 'Payment processing temporarily unavailable.' })
            };
        }

        if (error.type === 'StripeConnectionError') {
            return {
                statusCode: 500,
                headers: cors,
                body: JSON.stringify({ error: 'Network error. Please check your connection.' })
            };
        }

        if (error.type === 'StripeAuthenticationError') {
            console.error('Stripe authentication error - check API keys');
            return {
                statusCode: 500,
                headers: cors,
                body: JSON.stringify({ error: 'Payment system configuration error.' })
            };
        }

        return {
            statusCode: 500,
            headers: cors,
            body: JSON.stringify({ 
                error: 'Internal server error',
                message: error.message 
            })
        };
    }
};