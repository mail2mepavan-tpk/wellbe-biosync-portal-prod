/**
 * Approve Appointment and Capture Payment
 * Called when staff approves an appointment from the approval queue
 * Captures the previously authorized payment and updates appointment status
 */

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
        const { appointment_id, approved_by } = JSON.parse(event.body);

        if (!appointment_id) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Appointment ID required' })
            };
        }

        // 1. Get appointment details
        const { data: appointment, error: appointmentError } = await supabase
            .from('appointments')
            .select('*')
            .eq('id', appointment_id)
            .single();

        if (appointmentError || !appointment) {
            return {
                statusCode: 404,
                headers,
                body: JSON.stringify({ error: 'Appointment not found' })
            };
        }

        if (appointment.status !== 'pending_approval') {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    error: 'Appointment cannot be approved',
                    message: `Current status: ${appointment.status}`
                })
            };
        }

        // 2. Capture the payment
        let paymentCaptured = false;
        let captureError = null;

        if (appointment.payment_intent_id && !appointment.payment_intent_id.startsWith('test_')) {
            try {
                // Retrieve the payment intent
                const paymentIntent = await stripe.paymentIntents.retrieve(appointment.payment_intent_id);
                
                if (paymentIntent.status === 'requires_capture') {
                    // Capture the payment
                    const captured = await stripe.paymentIntents.capture(appointment.payment_intent_id);
                    paymentCaptured = captured.status === 'succeeded';
                    
                    console.log('Payment captured:', {
                        payment_intent_id: appointment.payment_intent_id,
                        amount: captured.amount,
                        status: captured.status
                    });
                } else if (paymentIntent.status === 'succeeded') {
                    // Already captured
                    paymentCaptured = true;
                } else {
                    captureError = `Payment intent status: ${paymentIntent.status}`;
                }
            } catch (error) {
                console.error('Payment capture error:', error);
                captureError = error.message;
                // Don't fail the approval if payment capture fails
                // Staff can handle payment issues separately
            }
        }

        // 3. Update appointment status
        const updateData = {
            status: 'confirmed',
            approved_at: new Date().toISOString(),
            approved_by: approved_by || 'system',
            updated_at: new Date().toISOString(),
            payment_status: paymentCaptured ? 'paid' : 'pending',
            payment_captured_at: paymentCaptured ? new Date().toISOString() : null,
            amount_paid: paymentCaptured ? appointment.total_amount : 0
        };

        if (captureError) {
            updateData.payment_notes = `Payment capture failed: ${captureError}`;
        }

        const { data: updatedAppointment, error: updateError } = await supabase
            .from('appointments')
            .update(updateData)
            .eq('id', appointment_id)
            .select()
            .single();

        if (updateError) {
            throw new Error(`Failed to update appointment: ${updateError.message}`);
        }

        // 4. Create calendar event
        const calendarEvent = {
            id: `cal_${appointment_id}`,
            appointment_id: appointment_id,
            title: `${appointment.first_name} ${appointment.last_name} - ${appointment.service_name}`,
            start_time: appointment.start_time,
            end_time: appointment.end_time,
            location: appointment.location,
            provider_id: appointment.provider_id,
            provider_name: appointment.provider_name || 'TBD',
            patient_id: appointment.patient_id,
            patient_name: `${appointment.first_name} ${appointment.last_name}`,
            patient_email: appointment.email,
            patient_phone: appointment.phone,
            service_id: appointment.service_id,
            service_name: appointment.service_name,
            duration_minutes: appointment.duration_minutes,
            color: '#4CAF50', // Green for confirmed
            status: 'confirmed',
            created_at: new Date().toISOString()
        };

        const { error: calendarError } = await supabase
            .from('calendar_events')
            .insert(calendarEvent);

        if (calendarError) {
            console.error('Calendar event creation failed:', calendarError);
            // Don't fail the approval if calendar creation fails
        }

        // 5. Send confirmation email (optional)
        // You can trigger email notification here

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                appointment: updatedAppointment,
                payment_captured: paymentCaptured,
                payment_error: captureError,
                calendar_created: !calendarError,
                message: paymentCaptured ? 
                    'Appointment approved and payment captured successfully' : 
                    'Appointment approved but payment capture failed - please process manually'
            })
        };

    } catch (error) {
        console.error('Approval error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to approve appointment',
                message: error.message 
            })
        };
    }
};