/**
 * Create Booking Payment Function
 * Handles Stripe payment processing for appointment bookings
 * Supports both full payments and deposits based on service configuration
 */

// Use shop's Stripe account
const stripe = require('stripe')(process.env.SHOP_STRIPE_SECRET_KEY || process.env.STRIPE_SECRET_KEY_SHOP || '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');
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
            service,
            metadata = {},
            customer_email,
            customer_name,
            payment_type = 'full', // 'full' or 'deposit'
            total_amount // Total appointment cost if paying deposit
        } = requestBody;

        // Validation
        if (!amount || amount < 50) { // Minimum $0.50
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Invalid amount. Minimum is $0.50' })
            };
        }

        if (!service) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Service name is required' })
            };
        }

        // Create payment metadata
        const paymentMetadata = {
            source: 'appointment_booking',
            service,
            payment_type,
            total_amount: total_amount || amount,
            booking_time: new Date().toISOString(),
            ...metadata
        };

        // Create payment intent with Stripe
        const paymentIntent = await stripe.paymentIntents.create({
            amount: Math.round(amount), // Ensure integer
            currency: 'usd',
            automatic_payment_methods: {
                enabled: true,
            },
            metadata: paymentMetadata,
            description: `Be Well Appointment - ${service}`,
            receipt_email: customer_email,
            statement_descriptor_suffix: 'BEWELL APPT',
            // Enable setup for future usage if member
            setup_future_usage: metadata.is_member ? 'on_session' : null,
        });

        // Log payment creation for tracking
        console.log('Payment intent created:', {
            id: paymentIntent.id,
            amount: paymentIntent.amount,
            service,
            payment_type,
            customer_email
        });

        // Try to store payment intent info in database (optional)
        try {
            const { error: dbError } = await supabase
                .from('payment_intents')
                .insert({
                    payment_intent_id: paymentIntent.id,
                    amount: paymentIntent.amount,
                    currency: paymentIntent.currency,
                    status: paymentIntent.status,
                    service_name: service,
                    customer_email,
                    customer_name,
                    payment_type,
                    total_amount: total_amount || amount,
                    metadata: paymentMetadata,
                    created_at: new Date().toISOString()
                });

            if (dbError) {
                console.error('Note: payment_intents table not available, skipping storage');
                // Don't fail the payment creation, just log
            }
        } catch (err) {
            console.log('Payment intent storage skipped - table may not exist');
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
                payment_type,
                total_amount: total_amount || amount
            })
        };

    } catch (error) {
        console.error('Payment creation error:', {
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
            console.error('Stripe authentication error - check API keys');
            return {
                statusCode: 500,
                headers,
                body: JSON.stringify({ 
                    error: 'Payment system configuration error' 
                })
            };
        }

        // Generic error response
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to create payment',
                message: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
            })
        };
    }
};