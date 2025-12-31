const { getStripeForLocation, parseLocation } = require('./utils/stripe-location-config');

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

        if (!amount_cents) {
            return {
                statusCode: 400,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    success: false, 
                    error: 'Missing required field: amount_cents' 
                })
            };
        }

        // Get location-specific Stripe instance
        const detectedLocation = location || parseLocation(body, event.headers);
        const stripe = getStripeForLocation(detectedLocation);
        
        console.log(`Creating terminal payment intent for ${detectedLocation} location`);

        // Location metadata map
        const locationMetadataMap = {
            UWM:        { business_unit: "CAFE",     location_code: "UWM_CAFE",        location_name: "UWM Cafe" },
            BHAM_CAFE:  { business_unit: "CAFE",     location_code: "BHAM_CAFE",       location_name: "Birmingham Cafe" },
            BHAM_FAC:   { business_unit: "FACILITY", location_code: "BHAM_FACILITY",   location_name: "Birmingham Facility" },
            BERK_CAFE:  { business_unit: "CAFE",     location_code: "BERK_CAFE",       location_name: "Berkeley Cafe" },
            BERK_FAC:   { business_unit: "FACILITY", location_code: "BERK_FACILITY",   location_name: "Berkeley Facility" }
        };

        // Get location metadata based on detected location
        const locationMetadata = locationMetadataMap[detectedLocation] || {
            business_unit: "UNKNOWN",
            location_code: detectedLocation || "UNKNOWN",
            location_name: detectedLocation || "Unknown Location"
        };

        // Add register_id (from terminal or default)
        locationMetadata.register_id = metadata.terminal_id || metadata.register_id || "POS-1";

        // Create payment intent specifically for terminal payments
        const paymentIntent = await stripe.paymentIntents.create({
            amount: amount_cents,
            currency: 'usd',
            payment_method_types: ['card_present'], // Specifically for terminal payments
            capture_method: 'automatic',
            metadata: {
                order_id: order_id || 'terminal_test',
                location: detectedLocation,
                ...metadata,
                ...locationMetadata
            },
            description: customer_name ? `Order for ${customer_name}` : 'Terminal payment'
        });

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
        console.error('Terminal payment intent creation error:', error);
        return {
            statusCode: 500,
            headers: { 
                'Content-Type': 'application/json',
                'Access-Control-Allow-Origin': '*'
            },
            body: JSON.stringify({ 
                success: false, 
                error: error.message || 'Failed to create terminal payment intent' 
            })
        };
    }
};