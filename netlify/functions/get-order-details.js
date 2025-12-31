const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

exports.handler = async (event, context) => {
    // Enable CORS
    const headers = {
        'Access-Control-Allow-Origin': process.env.ALLOWED_ORIGINS || 'https://bewelllifestylecenters.com',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
    };

    // Handle preflight
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 200, headers, body: '' };
    }

    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const { session_id } = JSON.parse(event.body);

        if (!session_id) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Session ID required' })
            };
        }

        // Retrieve session from Stripe
        const session = await stripe.checkout.sessions.retrieve(session_id);

        // Return order details
        const orderDetails = {
            id: session.id,
            customer_email: session.customer_details?.email || session.customer_email,
            amount_total: session.amount_total,
            currency: session.currency,
            payment_status: session.payment_status,
            created: session.created
        };

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({ 
                success: true, 
                order: orderDetails 
            })
        };

    } catch (error) {
        console.error('Error retrieving order details:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                success: false,
                error: 'Failed to retrieve order details' 
            })
        };
    }
};