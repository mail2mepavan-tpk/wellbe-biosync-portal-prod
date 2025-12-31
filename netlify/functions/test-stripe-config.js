exports.handler = async (event, context) => {
    const headers = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'GET, OPTIONS'
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers };
    }

    if (event.httpMethod !== 'GET') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        // Get environment variable info (safely)
        const envInfo = {
            hasStripeKey: !!process.env.STRIPE_SECRET_KEY,
            hasStripeShopKey: !!process.env.STRIPE_SECRET_KEY_SHOP,
            hasStripeCafeKey: !!process.env.STRIPE_SECRET_KEY_CAFE,
            hasStripeMembershipKey: !!process.env.STRIPE_SECRET_KEY_MEMBERSHIP,
            nodeEnv: process.env.NODE_ENV || 'not set',
            netlifyContext: process.env.CONTEXT || 'not set',
            
            // Extract account ID from key if possible (first 12 chars after sk_live_ or sk_test_)
            stripeAccountPrefix: process.env.STRIPE_SECRET_KEY ? 
                process.env.STRIPE_SECRET_KEY.substring(0, 20) + '...' : 
                'not set'
        };

        // Test creating a simple payment intent with minimal params
        let testResult = null;
        if (process.env.STRIPE_SECRET_KEY) {
            try {
                const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
                const paymentIntent = await stripe.paymentIntents.create({
                    amount: 100, // $1.00
                    currency: 'usd',
                    description: 'Test payment intent for configuration check'
                });
                
                testResult = {
                    success: true,
                    paymentIntentId: paymentIntent.id,
                    accountId: paymentIntent.id.split('_')[1], // Extract account ID from PI
                    status: paymentIntent.status,
                    created: new Date(paymentIntent.created * 1000).toISOString()
                };

                // Cancel the test payment intent
                await stripe.paymentIntents.cancel(paymentIntent.id);
            } catch (error) {
                testResult = {
                    success: false,
                    error: error.message,
                    type: error.type
                };
            }
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                environment: envInfo,
                testPaymentIntent: testResult,
                publicKeys: {
                    main: 'pk_live_51JFk2OLeFHoi9neB2OcQhLLQzlXwCFc2Vpp1Y0F5XQ6FqLJyVWMoybXlxg5kOvnPLkMKR2QfQiUMW4hX1HXf1nYz00hQTI7cKK',
                    cafe: 'pk_live_51NvOYc2ZhfpoiuSEel120wxNIa3LRcZKlrqK2O3cYti4EDukruYJNvV1b04Ik7dl5AaXWXidsaRy8LE5cS4xqr6U00VLwTUJO3',
                    shop: 'pk_live_51M6yWzBCRYVPEOX42xO6qvVnLvAPpJx9qBYGg6aeAqLKfgkFOTfaDFxKdOosI93I0DrJ0cL5qobYCHkzgSNaEkck007xVQ6uK2',
                    membership: 'pk_live_51PYWqyRtkYp12VnLNhAOtNgxGtWwn4VFfF3L1K4kOb8m6rHjYJTdqCEp2ynOSlVyJW0qMwwK1ZKYDN1UBuJEqFMa00eWM39TF1'
                },
                recommendation: 'Check Netlify environment variables to ensure STRIPE_SECRET_KEY matches the public key being used in the frontend.'
            })
        };

    } catch (error) {
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Configuration test failed', 
                details: error.message 
            })
        };
    }
};