/**
 * Capture payment for approved appointments
 * Called when staff approves a pending appointment
 */

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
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
        const { appointmentId } = JSON.parse(event.body);
        
        if (!appointmentId) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Appointment ID required' })
            };
        }

        // Get appointment with payment intent ID from meta field
        const { data: appointment, error: appointmentError } = await supabase
            .from('appointments')
            .select('meta, amount_paid')
            .eq('id', appointmentId)
            .single();

        if (appointmentError || !appointment) {
            console.error('Appointment not found:', appointmentError);
            return {
                statusCode: 404,
                headers,
                body: JSON.stringify({ error: 'Appointment not found' })
            };
        }

        // Extract payment intent ID from meta field
        const paymentIntentId = appointment.meta?.payment_intent_id;
        
        if (!paymentIntentId) {
            console.log('No payment intent found in appointment meta:', appointment.meta);
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'No payment to capture for this appointment' })
            };
        }

        // Capture the payment
        const paymentIntent = await stripe.paymentIntents.capture(
            paymentIntentId,
            {
                amount_to_capture: appointment.amount_paid // Amount in cents
            }
        );

        console.log('Payment captured successfully:', {
            payment_intent_id: paymentIntentId,
            amount: appointment.amount_paid / 100,
            status: paymentIntent.status
        });

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                payment_status: paymentIntent.status,
                amount_captured: paymentIntent.amount_received / 100
            })
        };

    } catch (error) {
        console.error('Capture payment error:', error);
        
        // Check if payment was already captured
        if (error.code === 'payment_intent_unexpected_state') {
            return {
                statusCode: 200,
                headers,
                body: JSON.stringify({
                    success: true,
                    message: 'Payment already captured'
                })
            };
        }
        
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                error: 'Failed to capture payment',
                message: error.message || 'An unexpected error occurred'
            })
        };
    }
};