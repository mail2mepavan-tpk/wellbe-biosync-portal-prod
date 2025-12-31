/**
 * Create Booking Payment Authorization Function
 * Handles Stripe payment authorization for appointment bookings
 * Uses manual capture to authorize but not charge until approval
 */

// Use shop's Stripe secret key if available, otherwise fall back to main account
const stripeKey = process.env.STRIPE_SECRET_KEY_SHOP || process.env.SHOP_STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY;

if (!stripeKey) {
    console.error('No Stripe secret key configured');
    throw new Error('Payment system not configured');
}

const stripe = require('stripe')(stripeKey);
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL || 'https://atkfcwdmmwayzyixlpum.supabase.co',
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY
);

exports.handler = async (event, context) => {
    // CORS headers
    const headers = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS'
    };

    // Handle preflight
    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers };
    }

    // Only allow POST
    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        // Parse request body
        const requestBody = JSON.parse(event.body || '{}');
        const {
            amount, // Amount in cents
            capture_method = 'manual', // Default to manual capture
            metadata = {},
            customer_email,
            customer_name
        } = requestBody;

        // Validation
        if (!amount || typeof amount !== 'number' || amount < 50) { // Minimum $0.50
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    error: 'Invalid amount. Must be a number and minimum $0.50',
                    received: { amount, type: typeof amount }
                })
            };
        }
        
        if (!customer_email) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Customer email is required for payment authorization' })
            };
        }

        // Create payment metadata
        const paymentMetadata = {
            source: 'appointment_booking_auth',
            capture_method: 'manual',
            booking_time: new Date().toISOString(),
            ...metadata
        };

        // Create payment intent with manual capture
        const paymentIntent = await stripe.paymentIntents.create({
            amount: Math.round(amount), // Ensure integer
            currency: 'usd',
            capture_method: 'manual', // IMPORTANT: This authorizes but doesn't capture
            automatic_payment_methods: {
                enabled: true,
            },
            metadata: paymentMetadata,
            description: `Be Well Appointment Authorization`,
            receipt_email: customer_email,
            statement_descriptor_suffix: 'BEWELL AUTH',
        });

        // Log payment creation for tracking
        console.log('Payment intent created (authorization only):', {
            id: paymentIntent.id,
            amount: paymentIntent.amount,
            capture_method: paymentIntent.capture_method,
            status: paymentIntent.status,
            customer_email
        });

        // Try to store payment intent info in database (optional)
        try {
            const { error: dbError } = await supabase
                .from('payment_authorizations')
                .insert({
                    payment_intent_id: paymentIntent.id,
                    amount: paymentIntent.amount,
                    currency: paymentIntent.currency,
                    status: paymentIntent.status,
                    capture_method: 'manual',
                    customer_email,
                    customer_name,
                    metadata: paymentMetadata,
                    expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
                    created_at: new Date().toISOString()
                });

            if (dbError) {
                console.log('Note: payment_authorizations table not available, continuing without storage');
                // Don't fail - table might not exist
            }
        } catch (err) {
            console.log('Payment authorization storage skipped - table may not exist');
        }

        // Return client secret for frontend confirmation
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                client_secret: paymentIntent.client_secret,
                payment_intent_id: paymentIntent.id,
                amount: paymentIntent.amount,
                capture_method: paymentIntent.capture_method,
                expires_in_days: 7
            })
        };

    } catch (error) {
        console.error('Payment authorization error:', {
            message: error.message,
            type: error.type,
            stack: error.stack
        });

        // Handle specific Stripe errors
        if (error.type === 'StripeCardError') {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    error: 'Card was declined',
                    message: error.message,
                    decline_code: error.decline_code 
                })
            };
        }

        if (error.type === 'StripeRateLimitError') {
            return {
                statusCode: 429,
                headers,
                body: JSON.stringify({ 
                    error: 'Too many requests. Please try again later.' 
                })
            };
        }

        if (error.type === 'StripeInvalidRequestError') {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    error: 'Invalid request',
                    message: error.message 
                })
            };
        }

        if (error.type === 'StripeAuthenticationError') {
            console.error('Stripe authentication error - check API keys', {
                error: error.message,
                keyUsed: stripeKey ? 'Key present' : 'No key found',
                envVars: {
                    hasShopKey: !!process.env.STRIPE_SECRET_KEY_SHOP,
                    hasAltShopKey: !!process.env.SHOP_STRIPE_SECRET_KEY,
                    hasMainKey: !!process.env.STRIPE_SECRET_KEY
                }
            });
            return {
                statusCode: 500,
                headers,
                body: JSON.stringify({ 
                    error: 'Payment system configuration error. Please contact support.' 
                })
            };
        }

        // Generic error response
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to create payment authorization',
                message: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
            })
        };
    }
};