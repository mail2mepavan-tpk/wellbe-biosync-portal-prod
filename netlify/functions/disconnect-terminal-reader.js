const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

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
        const body = JSON.parse(event.body || '{}');
        const { readerId } = body;
        
        if (!readerId) {
            return {
                statusCode: 400,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ error: 'Reader ID is required' })
            };
        }
        
        console.log(`Attempting to force disconnect reader: ${readerId}`);
        
        // Get the reader's current status
        const reader = await stripe.terminal.readers.retrieve(readerId);
        
        console.log(`Reader status: ${reader.status}`);
        
        // You can't directly force disconnect from the API
        // But we can return information about the reader's status
        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({ 
                success: true,
                reader: {
                    id: reader.id,
                    label: reader.label,
                    status: reader.status,
                    location: reader.location,
                    device_type: reader.device_type,
                    last_seen_at: reader.last_seen_at
                },
                message: reader.status === 'online' 
                    ? 'Reader is online and available for connection' 
                    : `Reader is ${reader.status}. Please check the device.`
            })
        };

    } catch (error) {
        console.error('Terminal reader disconnect error:', error);
        return {
            statusCode: 500,
            headers: { 
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({ 
                error: error.message || 'Failed to check reader status' 
            })
        };
    }
};