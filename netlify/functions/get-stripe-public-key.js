/**
 * Returns the correct Stripe public key based on the configured secret key
 * This ensures frontend and backend are always in sync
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
        // Map of account IDs to public keys
        const publicKeyMap = {
            // Main Be Well account
            'acct_1JFk2OLeFHoi9neB': 'pk_live_51JFk2OLeFHoi9neB2OcQhLLQzlXwCFc2Vpp1Y0F5XQ6FqLJyVWMoybXlxg5kOvnPLkMKR2QfQiUMW4hX1HXf1nYz00hQTI7cKK',
            // Shop account
            'acct_1M6yWzBCRYVPEOX4': 'pk_live_51M6yWzBCRYVPEOX42xO6qvVnLvAPpJx9qBYGg6aeAqLKfgkFOTfaDFxKdOosI93I0DrJ0cL5qobYCHkzgSNaEkck007xVQ6uK2',
            // Membership account
            'acct_1PYWqyRtkYp12VnL': 'pk_live_51PYWqyRtkYp12VnLNhAOtNgxGtWwn4VFfF3L1K4kOb8m6rHjYJTdqCEp2ynOSlVyJW0qMwwK1ZKYDN1UBuJEqFMa00eWM39TF1',
            // Cafe account
            'acct_1NvOYc2ZhfpoiuSE': 'pk_live_51NvOYc2ZhfpoiuSEel120wxNIa3LRcZKlrqK2O3cYti4EDukruYJNvV1b04Ik7dl5AaXWXidsaRy8LE5cS4xqr6U00VLwTUJO3'
        };

        // Get the configured Stripe key
        const stripeKey = process.env.STRIPE_SECRET_KEY_SHOP || 
                         process.env.SHOP_STRIPE_SECRET_KEY || 
                         process.env.STRIPE_SECRET_KEY;

        if (!stripeKey) {
            return {
                statusCode: 500,
                headers,
                body: JSON.stringify({ 
                    error: 'No Stripe key configured',
                    publicKey: publicKeyMap['acct_1JFk2OLeFHoi9neB'] // Default to main account
                })
            };
        }

        // Get account info to determine which public key to use
        const stripe = require('stripe')(stripeKey);
        
        try {
            const account = await stripe.accounts.retrieve();
            const publicKey = publicKeyMap[account.id];

            if (!publicKey) {
                console.error('Unknown Stripe account:', account.id);
                return {
                    statusCode: 200,
                    headers,
                    body: JSON.stringify({
                        warning: 'Unknown account, using default key',
                        accountId: account.id,
                        publicKey: publicKeyMap['acct_1JFk2OLeFHoi9neB'] // Default to main account
                    })
                };
            }

            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({
                    publicKey: publicKey,
                    accountId: account.id,
                    accountName: account.business_profile?.name
                })
            };

        } catch (stripeError) {
            console.error('Stripe error:', stripeError);
            // If Stripe fails, default to main account
            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({
                    error: 'Could not retrieve account info, using default',
                    publicKey: publicKeyMap['acct_1JFk2OLeFHoi9neB']
                })
            };
        }

    } catch (error) {
        console.error('Unexpected error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                error: 'Internal server error',
                message: error.message
            })
        };
    }
};