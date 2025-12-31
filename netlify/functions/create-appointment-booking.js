/**
 * Create Appointment Booking Function
 * Saves appointment data to the database after successful payment
 * Handles patient creation/lookup, appointment scheduling, and status tracking
 */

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
        // Parse appointment data
        let appointmentData;
        try {
            appointmentData = JSON.parse(event.body);
        } catch (parseError) {
            console.error('JSON parsing error:', parseError.message);
            console.error('Raw body:', event.body);
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    error: 'Invalid JSON in request body',
                    message: parseError.message
                })
            };
        }
        
        // Validate required fields
        const required = [
            'service_id', 'location', 'patient', 'start_time',
            'duration_minutes', 'total_amount', 'status'
        ];
        
        for (const field of required) {
            if (appointmentData[field] === undefined || appointmentData[field] === null || appointmentData[field] === '') {
                return {
                    statusCode: 400,
                    headers,
                    body: JSON.stringify({ 
                        error: `Missing required field: ${field}` 
                    })
                };
            }
        }

        // Handle amount_paid vs amount_authorized (booking form sends amount_authorized: amount, amount_paid: 0)
        const amountPaid = appointmentData.amount_paid || 0;
        const amountAuthorized = appointmentData.amount_authorized || appointmentData.total_amount;

        // Start a transaction
        const timestamp = new Date().toISOString();
        
        // 1. Find or create patient
        let patientId;
        const { first_name, last_name, email, phone, dob } = appointmentData.patient;
        
        // Check if patient exists by email
        const { data: existingPatient } = await supabase
            .from('master_patients')
            .select('id')
            .eq('email', email)
            .single();
        
        if (existingPatient) {
            patientId = existingPatient.id;
            
            // Update patient info if provided
            await supabase
                .from('master_patients')
                .update({
                    phone: phone || existingPatient.phone,
                    updated_at: timestamp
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
                    created_at: timestamp,
                    updated_at: timestamp
                })
                .select()
                .single();
            
            if (patientError) {
                throw new Error(`Failed to create patient: ${patientError.message}`);
            }
            
            patientId = newPatient.id;
        }

        // 2. Get service details
        const { data: service, error: serviceError } = await supabase
            .from('services')
            .select('*')
            .eq('id', appointmentData.service_id)
            .single();
        
        if (serviceError || !service) {
            throw new Error('Invalid service ID');
        }

        // 3. Generate appointment ID
        const appointmentId = `BW-${Date.now().toString().slice(-6)}-${service.code || 'APT'}`;
        
        // 4. Calculate end time
        const startTime = new Date(appointmentData.start_time);
        const endTime = new Date(startTime.getTime() + (appointmentData.duration_minutes * 60000));

        // 5. RELAXED conflict checking - try to check for conflicts but don't fail if table is missing
        let conflicts = [];
        let hasConflicts = false;
        let conflictDetails = [];
        
        try {
            const { data: conflictData, error: conflictError } = await supabase
                .from('appointments')
                .select('id, service_name, start_time, end_time, provider')
                .eq('location', appointmentData.location)
                .in('status', ['scheduled', 'confirmed', 'checked_in', 'pending', 'approved'])
                .neq('status', 'cancelled');
            
            if (conflictError) {
                console.log('Conflict check warning (continuing anyway):', conflictError.message);
                // Don't throw error - continue with booking
                conflicts = [];
            } else {
                conflicts = conflictData || [];
            }
        } catch (err) {
            console.log('Conflict check skipped due to error (continuing with booking):', err.message);
            conflicts = [];
        }
        
        // Check for time overlaps (already initialized above)
        if (conflicts && conflicts.length > 0) {
            conflicts.forEach(apt => {
                try {
                    const aptStart = new Date(apt.start_time);
                    const aptEnd = new Date(apt.end_time);
                    
                    // Check if there's any overlap
                    if (startTime < aptEnd && endTime > aptStart) {
                        // If provider is specified, only flag if same provider
                        if (appointmentData.provider_id || appointmentData.provider) {
                            if (apt.provider === (appointmentData.provider || providerName)) {
                                hasConflicts = true;
                                conflictDetails.push(apt);
                            }
                        } else {
                            // No provider specified, check general availability
                            hasConflicts = true;
                            conflictDetails.push(apt);
                        }
                    }
                } catch (dateErr) {
                    console.log('Date parsing error in conflict check, skipping:', dateErr.message);
                }
            });
        }

        if (hasConflicts) {
            console.log('Booking conflict detected:', {
                requested: { start: startTime, end: endTime },
                conflicts: conflictDetails
            });
            
            return {
                statusCode: 409,
                headers,
                body: JSON.stringify({ 
                    error: 'Time slot no longer available',
                    message: 'This time slot has been booked. Please select another time.',
                    conflicts: conflictDetails.length
                })
            };
        }

        // 6. Get provider name if provider_id is provided
        let providerName = null;
        if (appointmentData.provider_id) {
            const { data: provider } = await supabase
                .from('staff_members')
                .select('first_name, last_name')
                .eq('id', appointmentData.provider_id)
                .single();
            
            if (provider) {
                providerName = `${provider.first_name} ${provider.last_name}`;
            }
        } else if (appointmentData.provider) {
            providerName = appointmentData.provider;
        }

        // 7. Create appointment with essential fields only
        const appointmentRecord = {
            id: uuidv4(),
            patient_id: patientId,
            service_name: service.name,
            start_time: startTime.toISOString(),
            end_time: endTime.toISOString(),
            location: appointmentData.location,
            notes: `${appointmentData.patient.notes || ''} | Booking: ${appointmentData.channel || 'online'} | Payment: ${amountPaid < appointmentData.total_amount ? 'deposit' : 'full'}${appointmentData.patient.referral_source ? ' | Referral: ' + appointmentData.patient.referral_source : ''}`,
            status: appointmentData.status,
            provider: providerName,
            created_at: timestamp
        };

        const { data: appointment, error: appointmentError } = await supabase
            .from('appointments')
            .insert(appointmentRecord)
            .select()
            .single();

        if (appointmentError) {
            throw new Error(`Failed to create appointment: ${appointmentError.message}`);
        }

        // 7. Create appointment_services records for add-ons (optional)
        if (appointmentData.addons && appointmentData.addons.length > 0) {
            try {
                const addonRecords = appointmentData.addons.map(addon => ({
                    appointment_id: appointment.id,
                    key: `addon_${addon.id}`,
                    name: addon.name,
                    duration_min: addon.duration || 0,
                    price_cents: addon.price * 100,
                    meta: { addon_id: addon.id }
                }));

                const { error: addonError } = await supabase
                    .from('appointment_services')
                    .insert(addonRecords);
                
                if (addonError) {
                    console.log('Add-ons table warning (continuing anyway):', addonError.message);
                }
            } catch (addonErr) {
                console.log('Add-ons table not available, continuing without add-on records');
            }
        }

        // 8. Create payment record (optional)
        try {
            const { error: paymentError } = await supabase
                .from('appointment_payments')
                .insert({
                    appointment_id: appointment.id,
                    amount_cents: amountPaid * 100,
                    currency: 'USD',
                    status: amountPaid > 0 ? 'paid' : 'authorized',
                    method: 'stripe',
                    external_ref: appointmentData.payment_intent_id || 'manual_booking',
                    created_at: timestamp,
                    meta: {
                        payment_type: amountPaid < appointmentData.total_amount ? 'deposit' : 'full',
                        amount_authorized_cents: amountAuthorized * 100,
                        total_amount_cents: appointmentData.total_amount * 100
                    }
                });

            if (paymentError) {
                console.log('Payment record warning (continuing anyway):', paymentError.message);
            }
        } catch (paymentErr) {
            console.log('Payment table not available, continuing without payment record');
        }

        // 9. Log activity (optional)
        try {
            await supabase
                .from('activity_log')
                .insert({
                    activity_type: 'appointment_booked',
                    activity_description: `New appointment booked: ${service.name} at ${appointmentData.location} for ${first_name} ${last_name}`,
                    metadata: {
                        appointment_id: appointment.id,
                        service: service.name,
                        location: appointmentData.location,
                        patient_name: `${first_name} ${last_name}`,
                        start_time: startTime.toISOString(),
                        booking_channel: appointmentData.channel || 'online_booking'
                    },
                    created_at: timestamp
                });
        } catch (activityErr) {
            console.log('Activity log not available, continuing without logging');
        }

        // 10. Provider name already set above

        // Generate confirmation number
        const confirmationNumber = `BWC${appointmentId.replace('BW-', '')}`;

        // Return success response
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                appointment: {
                    id: appointment.id,
                    appointment_id: appointmentId,
                    confirmation_number: confirmationNumber,
                    service_name: service.name,
                    location: appointmentData.location,
                    start_time: startTime.toISOString(),
                    end_time: endTime.toISOString(),
                    provider_name: providerName,
                    amount_paid: amountPaid,
                    amount_authorized: amountAuthorized,
                    balance_due: appointmentData.total_amount - amountPaid,
                    status: appointment.status
                },
                patient_id: patientId,
                message: 'Appointment booked successfully!'
            })
        };

    } catch (error) {
        console.error('Appointment booking error:', error);
        
        // Safely log appointment data (it might not be defined if JSON parsing failed)
        try {
            if (typeof appointmentData !== 'undefined') {
                console.error('Appointment data received:', JSON.stringify(appointmentData, null, 2));
            } else {
                console.error('appointmentData is undefined - JSON parsing may have failed');
                console.error('Raw request body:', event.body);
            }
        } catch (logError) {
            console.error('Error logging appointment data:', logError.message);
        }
        
        // Check for specific error types
        if (error.message.includes('unique constraint')) {
            return {
                statusCode: 409,
                headers,
                body: JSON.stringify({
                    error: 'Appointment already exists',
                    message: 'This appointment has already been booked.'
                })
            };
        }
        
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({
                error: 'Failed to book appointment',
                message: error.message || 'An unexpected error occurred',
                details: process.env.NODE_ENV === 'development' ? error.stack : undefined
            })
        };
    }
};