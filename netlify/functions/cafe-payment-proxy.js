/**
 * Cafe Payment Proxy
 * 
 * This function creates a proxy layer to handle the Stripe account mismatch issue.
 * It allows the frontend to use Payment Intents created with STRIPE_SECRET_KEY_CAFE
 * while avoiding the 401 cross-key access errors.
 */

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY_CAFE);

exports.handler = async (event) => {
    const headers = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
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
        const { action, payment_intent_id, payment_method_id } = JSON.parse(event.body);

        let result;

        switch (action) {
            case 'retrieve':
                // Retrieve payment intent details
                const paymentIntent = await stripe.paymentIntents.retrieve(payment_intent_id);
                result = {
                    success: true,
                    paymentIntent: {
                        id: paymentIntent.id,
                        amount: paymentIntent.amount,
                        status: paymentIntent.status,
                        client_secret: paymentIntent.client_secret,
                        payment_method: paymentIntent.payment_method,
                        metadata: paymentIntent.metadata
                    }
                };
                break;

            case 'confirm':
                // Confirm payment intent with payment method
                const confirmedIntent = await stripe.paymentIntents.confirm(
                    payment_intent_id,
                    {
                        payment_method: payment_method_id,
                        return_url: `${process.env.URL || 'https://bewelllifestylecenters.com'}/cafe-payment-success`
                    }
                );
                result = {
                    success: true,
                    paymentIntent: confirmedIntent
                };
                break;

            case 'update':
                // Update payment intent (e.g., add payment method)
                const updatedIntent = await stripe.paymentIntents.update(
                    payment_intent_id,
                    {
                        payment_method: payment_method_id
                    }
                );
                result = {
                    success: true,
                    paymentIntent: updatedIntent
                };
                break;

            default:
                throw new Error('Invalid action specified');
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify(result)
        };

    } catch (error) {
        console.error('Payment proxy error:', error);
        return {
            statusCode: error.statusCode || 500,
            headers,
            body: JSON.stringify({
                success: false,
                error: error.message
            })
        };
    }
};