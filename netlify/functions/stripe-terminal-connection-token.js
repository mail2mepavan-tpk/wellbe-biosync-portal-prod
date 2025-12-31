const { getStripeForLocation, getTerminalLocationId, parseLocation } = require('./utils/stripe-location-config');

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
        const { location, locationId } = body;
        
        // Detect location
        const detectedLocation = location || parseLocation(body, event.headers);
        
        // Get location-specific Stripe instance
        const stripe = getStripeForLocation(detectedLocation);
        
        // Get the terminal location ID - prefer the one sent in request, fallback to config
        const terminalLocationId = locationId || getTerminalLocationId(detectedLocation);
        
        console.log(`Creating connection token for ${detectedLocation} location (${terminalLocationId})`);
        
        // Create a new connection token for Stripe Terminal with location-specific account
        const connectionToken = await stripe.terminal.connectionTokens.create({
            location: terminalLocationId
        });

        return {
            statusCode: 200,
            headers: {
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({ 
                secret: connectionToken.secret
            })
        };

    } catch (error) {
        console.error('Terminal connection token error:', error);
        return {
            statusCode: 500,
            headers: { 
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({ 
                error: error.message || 'Failed to create connection token' 
            })
        };
    }
};