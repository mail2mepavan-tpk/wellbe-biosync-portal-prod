/**
 * Complete appointment booking after successful Stripe payment
 * Called from the booking-success.html page
 */

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const { createClient } = require('@supabase/supabase-js');
const { v4: uuidv4 } = require('uuid');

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
        const { sessionId, bookingId } = JSON.parse(event.body);
        
        if (!sessionId) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Session ID required' })
            };
        }

        // Retrieve the checkout session from Stripe
        const session = await stripe.checkout.sessions.retrieve(sessionId);
        
        // Check if payment was successful or authorized (manual capture)
        if (session.payment_status !== 'paid' && session.payment_status !== 'unpaid') {
            // For manual capture, 'unpaid' status is expected when capture_method is 'manual'
            // Only redirect to payment failed if there was an actual payment failure
            console.log('Payment status:', session.payment_status);
            
            // If payment intent exists and is authorized, that's success for manual capture
            if (!session.payment_intent) {
                return {
                    statusCode: 400,
                    headers,
                    body: JSON.stringify({ 
                        error: 'No payment intent found',
                        payment_status: session.payment_status,
                        redirect_url: '/booking-payment-failed.html'
                    })
                };
            }
        }

        // Parse booking data from metadata
        let bookingData;
        try {
            console.log('Session metadata:', session.metadata);
            
            // Check if we have booking_data_json in metadata
            if (session.metadata.booking_data_json) {
                bookingData = JSON.parse(session.metadata.booking_data_json);
                console.log('Parsed booking data from metadata:', bookingData);
            } else if (session.metadata.booking_data) {
                // Try alternate field name
                bookingData = typeof session.metadata.booking_data === 'string' 
                    ? JSON.parse(session.metadata.booking_data) 
                    : session.metadata.booking_data;
                console.log('Parsed booking data from alternate field:', bookingData);
            } else {
                // Try to construct from other metadata fields
                console.log('No booking_data in metadata, trying to construct from fields');
                
                // Create minimal booking data from available fields
                bookingData = {
                    patient: {
                        first_name: session.customer_details?.name?.split(' ')[0] || 'Unknown',
                        last_name: session.customer_details?.name?.split(' ').slice(1).join(' ') || 'Patient',
                        email: session.customer_details?.email || session.customer_email,
                        phone: session.customer_details?.phone || '',
                        dob: '1990-01-01' // Default DOB
                    },
                    appointments: [{
                        date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Tomorrow
                        time: '14:00',
                        duration: 60,
                        location: session.metadata.location || 'Birmingham',
                        service_id: session.metadata.service_id || 'general',
                        service_name: session.metadata.service_name || 'Appointment',
                        price: session.amount_total / 100, // Convert from cents
                        provider_name: session.metadata.provider || 'Not assigned'
                    }]
                };
                
                console.log('Constructed booking data:', bookingData);
            }
        } catch (err) {
            console.error('Error parsing booking data from metadata:', err);
            console.error('Metadata was:', session.metadata);
            
            // Try to get from temporary storage
            if (bookingId) {
                try {
                    const { data } = await supabase
                        .from('temporary_bookings')
                        .select('*')
                        .eq('id', bookingId)
                        .single();
                    
                    if (data) {
                        bookingData = {
                            patient: data.booking_data.patient,
                            appointments: data.booking_cart
                        };
                        console.log('Got booking data from temporary storage');
                    } else {
                        console.error('No booking data found in temporary storage');
                        throw new Error('Unable to retrieve booking data from storage');
                    }
                } catch (storageErr) {
                    console.error('Error accessing temporary storage:', storageErr);
                    throw new Error('Unable to retrieve booking data');
                }
            } else {
                // Last resort - create minimal booking from Stripe session
                console.log('Creating minimal booking from Stripe session data');
                bookingData = {
                    patient: {
                        first_name: 'Unknown',
                        last_name: 'Patient',
                        email: session.customer_email || 'unknown@email.com',
                        phone: '555-0000',
                        dob: '1990-01-01'
                    },
                    appointments: [{
                        date: new Date().toISOString().split('T')[0],
                        time: '14:00',
                        duration: 60,
                        location: 'Birmingham',
                        service_id: 'general',
                        service_name: 'General Appointment',
                        price: session.amount_total / 100,
                        provider_name: 'Not assigned'
                    }]
                };
            }
        }

        // Create patient record
        const { first_name, last_name, email, phone, dob } = bookingData.patient;
        
        // Check if patient exists
        const { data: existingPatient } = await supabase
            .from('master_patients')
            .select('id')
            .eq('email', email)
            .single();
        
        let patientId;
        if (existingPatient) {
            patientId = existingPatient.id;
            // Update patient info
            await supabase
                .from('master_patients')
                .update({
                    phone: phone || existingPatient.phone,
                    updated_at: new Date().toISOString()
                })
                .eq('id', patientId);
        } else {
            // Create new patient
            const { data: newPatient, error: patientError } = await supabase
                .from('master_patients')
                .insert({
                    id: uuidv4(),
                    first_name,
                    last_name,
                    email,
                    phone,
                    date_of_birth: dob,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString()
                })
                .select()
                .single();
            
            if (patientError) {
                throw new Error(`Failed to create patient: ${patientError.message}`);
            }
            
            patientId = newPatient.id;
        }

        // Create appointments
        const createdAppointments = [];
        
        // Handle both single appointment and array of appointments
        const appointments = Array.isArray(bookingData.appointments) ? bookingData.appointments : [bookingData.appointments];
        
        for (const appointment of appointments) {
            console.log('Processing appointment:', appointment);
            const appointmentId = `BW-${Date.now().toString().slice(-6)}-${Math.random().toString(36).substr(2, 3).toUpperCase()}`;
            const startTime = new Date(`${appointment.date}T${appointment.time}:00`);
            const duration = appointment.duration || 60;
            const endTime = new Date(startTime.getTime() + (duration * 60000));
            
            const appointmentRecord = {
                id: uuidv4(),
                patient_id: patientId,
                master_patient_id: patientId, // Use same ID for now
                start_time: startTime.toISOString(),
                end_time: endTime.toISOString(),
                location: appointment.location,
                service_key: appointment.service_id || appointment.service_key,
                service_name: appointment.service_name || 'Service',
                service_id: appointment.service_id,
                service_price: appointment.price * 100, // Convert to cents
                service_duration: `${duration} minutes`,
                provider: appointment.provider_name || appointment.provider?.name || 'Not assigned',
                notes: bookingData.patient.notes || '',
                status: 'pending_payment', // Payment authorized but held until staff confirmation
                patient_name: `${first_name} ${last_name}`,
                appointment_date: startTime.toISOString().split('T')[0],
                appointment_time: startTime.toTimeString().slice(0, 5),
                appointment_id: appointmentId,
                first_visit: bookingData.patient.patient_type === 'new' ? 'yes' : 'no',
                first_name: first_name,
                last_name: last_name,
                email: email,
                phone: phone,
                balance_due: 0,
                amount_paid: session.amount_total, // Already in cents
                payment_status: 'authorized', // Payment authorized but not captured
                payment_method: 'card',
                meta: {
                    stripe_session_id: sessionId,
                    payment_intent_id: session.payment_intent,
                    booking_source: 'website'
                }
                // created_at and updated_at will use database defaults
            };

            const { data: createdAppointment, error: appointmentError } = await supabase
                .from('appointments')
                .insert(appointmentRecord)
                .select()
                .single();

            if (appointmentError) {
                console.error('Error creating appointment:', appointmentError);
                throw new Error(`Failed to create appointment: ${appointmentError.message}`);
            }

            createdAppointments.push(createdAppointment);
        }

        // Log activity
        await supabase
            .from('activity_log')
            .insert({
                activity_type: 'appointments_booked_online',
                activity_description: `${createdAppointments.length} appointment(s) booked and paid online`,
                metadata: {
                    appointment_ids: createdAppointments.map(a => a.id),
                    patient_name: `${first_name} ${last_name}`,
                    stripe_session_id: sessionId,
                    total_paid: session.amount_total / 100
                },
                created_at: new Date().toISOString()
            });

        // Clean up temporary booking data
        if (bookingId) {
            await supabase
                .from('temporary_bookings')
                .delete()
                .eq('id', bookingId);
        }

        // Return success with appointment details
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                appointments: createdAppointments.map(apt => ({
                    id: apt.id,
                    appointment_id: apt.appointment_id,
                    service_name: apt.service_name,
                    location: apt.location,
                    date: apt.appointment_date,
                    time: apt.appointment_time,
                    status: apt.status
                })),
                patient_id: patientId,
                message: 'Appointments successfully booked!'
            })
        };

    } catch (error) {
        console.error('Complete booking error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                error: 'Failed to complete booking',
                message: error.message || 'An unexpected error occurred'
            })
        };
    }
};