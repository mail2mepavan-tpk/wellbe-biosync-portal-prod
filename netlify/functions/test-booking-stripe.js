/**
 * Test Stripe configuration for booking system
 * This helps diagnose Stripe authentication issues
 */

exports.handler = async (event) => {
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
        // Check which Stripe keys are configured
        const config = {
            has_STRIPE_SECRET_KEY: !!process.env.STRIPE_SECRET_KEY,
            has_SHOP_STRIPE_SECRET_KEY: !!process.env.SHOP_STRIPE_SECRET_KEY,
            has_STRIPE_SECRET_KEY_SHOP: !!process.env.STRIPE_SECRET_KEY_SHOP,
            has_STRIPE_SECRET_KEY_CAFE: !!process.env.STRIPE_SECRET_KEY_CAFE,
            expected_public_key: 'pk_live_51M6yWzBCRYVPEOX42xO6qvVnLvAPpJx9qBYGg6aeAqLKfgkFOTfaDFxKdOosI93I0DrJ0cL5qobYCHkzgSNaEkck007xVQ6uK2'
        };

        // Try to test each available key
        const keyTests = {};

        // Test main STRIPE_SECRET_KEY
        if (process.env.STRIPE_SECRET_KEY) {
            try {
                const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
                const account = await stripe.accounts.retrieve();
                keyTests.STRIPE_SECRET_KEY = {
                    success: true,
                    account_id: account.id,
                    account_name: account.business_profile?.name,
                    matches_expected: account.id === 'acct_1M6yWzBCRYVPEOX4'
                };
            } catch (error) {
                keyTests.STRIPE_SECRET_KEY = {
                    success: false,
                    error: error.type || error.message
                };
            }
        }

        // Test SHOP_STRIPE_SECRET_KEY
        if (process.env.SHOP_STRIPE_SECRET_KEY) {
            try {
                const stripe = require('stripe')(process.env.SHOP_STRIPE_SECRET_KEY);
                const account = await stripe.accounts.retrieve();
                keyTests.SHOP_STRIPE_SECRET_KEY = {
                    success: true,
                    account_id: account.id,
                    account_name: account.business_profile?.name,
                    matches_expected: account.id === 'acct_1M6yWzBCRYVPEOX4'
                };
            } catch (error) {
                keyTests.SHOP_STRIPE_SECRET_KEY = {
                    success: false,
                    error: error.type || error.message
                };
            }
        }

        // Create recommendation
        let recommendation = '';
        const workingKey = Object.entries(keyTests).find(([key, test]) => test.success && test.matches_expected);
        
        if (workingKey) {
            recommendation = `Use process.env.${workingKey[0]} in create-booking-payment-auth.js`;
        } else if (Object.values(keyTests).some(test => test.success)) {
            recommendation = 'A Stripe key is working but may not match the expected account. Check if the public key in book-appointment-new.html is correct.';
        } else {
            recommendation = 'No working Stripe keys found. Please add STRIPE_SECRET_KEY to your Netlify environment variables.';
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                environment_config: config,
                key_tests: keyTests,
                recommendation: recommendation,
                note: 'The frontend expects account ID acct_1M6yWzBCRYVPEOX4 based on the public key'
            }, null, 2)
        };

    } catch (error) {
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                error: 'Test failed',
                message: error.message,
                type: error.type
            })
        };
    }
};