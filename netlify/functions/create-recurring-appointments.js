// create-recurring-appointments.js
// Handles creation of recurring appointments

const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY
);

exports.handler = async (event) => {
    const headers = {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    };

    if (event.httpMethod === 'OPTIONS') {
        return { statusCode: 204, headers };
    }

    if (event.httpMethod !== 'POST') {
        return {
            statusCode: 405,
            headers,
            body: JSON.stringify({ error: 'Method not allowed' })
        };
    }

    try {
        const body = JSON.parse(event.body);
        const {
            // Base appointment data
            patient_id,
            patient_name,
            patient_email,
            patient_phone,
            service_id,
            staff_member_id,
            location,
            duration_minutes,
            price,
            notes,
            
            // Recurring settings
            start_date,
            start_time,
            recurrence_pattern, // 'daily', 'weekly', 'biweekly', 'monthly'
            recurrence_interval, // e.g., every 2 weeks
            recurrence_days, // for weekly: [1, 3, 5] (Mon, Wed, Fri)
            recurrence_end_type, // 'count' or 'date'
            recurrence_count, // number of appointments
            recurrence_end_date, // end date
            
            // Payment settings
            payment_collected, // for first appointment
            payment_method,
            payment_intent_id
        } = body;

        // Validate required fields
        if (!patient_name || !service_id || !staff_member_id || !location || !start_date || !start_time) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    error: 'Missing required fields',
                    required: ['patient_name', 'service_id', 'staff_member_id', 'location', 'start_date', 'start_time']
                })
            };
        }

        // Get service details
        const { data: service, error: serviceError } = await supabase
            .from('services')
            .select('*')
            .eq('id', service_id)
            .single();

        if (serviceError) {
            return {
                statusCode: 404,
                headers,
                body: JSON.stringify({ error: 'Service not found' })
            };
        }

        // Generate appointment dates based on recurrence pattern
        const appointmentDates = generateRecurringDates({
            start_date,
            recurrence_pattern,
            recurrence_interval: recurrence_interval || 1,
            recurrence_days,
            recurrence_end_type,
            recurrence_count,
            recurrence_end_date
        });

        if (appointmentDates.length === 0) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'No valid appointment dates generated' })
            };
        }

        // Create recurring appointments group
        const { data: recurringGroup, error: groupError } = await supabase
            .from('recurring_appointment_groups')
            .insert({
                patient_id,
                patient_name,
                service_id,
                staff_member_id,
                location,
                recurrence_pattern,
                recurrence_interval,
                recurrence_days,
                total_appointments: appointmentDates.length,
                created_at: new Date().toISOString()
            })
            .select()
            .single();

        if (groupError) {
            throw new Error('Failed to create recurring group: ' + groupError.message);
        }

        // Create individual appointments
        const appointments = [];
        const errors = [];

        for (let i = 0; i < appointmentDates.length; i++) {
            const appointmentDate = appointmentDates[i];
            const startDateTime = new Date(`${appointmentDate}T${start_time}`);
            const endDateTime = new Date(startDateTime.getTime() + duration_minutes * 60000);

            // Check availability for each appointment
            const availabilityCheck = await fetch(process.env.URL + '/.netlify/functions/check-appointment-availability', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    service_id,
                    location,
                    start_time: startDateTime.toISOString(),
                    duration_minutes,
                    staff_member_id
                })
            });

            const availability = await availabilityCheck.json();

            if (!availability.available) {
                errors.push({
                    date: appointmentDate,
                    reason: availability.reason || 'Not available'
                });
                continue;
            }

            // Create appointment
            const appointmentData = {
                patient_id,
                patient_name,
                patient_email,
                patient_phone,
                service_id,
                service_name: service.name,
                staff_member_id,
                location,
                start_time: startDateTime.toISOString(),
                end_time: endDateTime.toISOString(),
                duration_minutes,
                price,
                status: i === 0 && payment_collected ? 'confirmed' : 'scheduled',
                recurring_group_id: recurringGroup.id,
                recurring_index: i + 1,
                notes: notes || '',
                created_at: new Date().toISOString()
            };

            // First appointment may have payment
            if (i === 0 && payment_collected) {
                appointmentData.payment_status = 'paid';
                appointmentData.payment_amount = price;
                appointmentData.payment_method = payment_method;
                appointmentData.payment_intent_id = payment_intent_id;
                appointmentData.balance_due = 0;
            } else {
                appointmentData.payment_status = 'pending';
                appointmentData.payment_amount = 0;
                appointmentData.balance_due = price;
            }

            const { data: appointment, error: appointmentError } = await supabase
                .from('appointments')
                .insert(appointmentData)
                .select()
                .single();

            if (appointmentError) {
                errors.push({
                    date: appointmentDate,
                    reason: appointmentError.message
                });
            } else {
                appointments.push(appointment);
            }
        }

        // Update recurring group with created appointments
        await supabase
            .from('recurring_appointment_groups')
            .update({
                successful_appointments: appointments.length,
                failed_appointments: errors.length,
                appointment_ids: appointments.map(a => a.id)
            })
            .eq('id', recurringGroup.id);

        // Log activity
        await supabase.from('activity_log').insert({
            activity_type: 'recurring_appointments_created',
            activity_description: `Created ${appointments.length} recurring appointments for ${patient_name}`,
            metadata: {
                patient_id,
                patient_name,
                service_id,
                service_name: service.name,
                recurrence_pattern,
                total_requested: appointmentDates.length,
                total_created: appointments.length,
                total_failed: errors.length,
                recurring_group_id: recurringGroup.id
            },
            performed_by: 'system',
            performed_at: new Date().toISOString()
        });

        // Send confirmation email for the series
        if (patient_email && appointments.length > 0) {
            // Send email with all appointment dates
            await fetch(process.env.URL + '/.netlify/functions/send-recurring-confirmation', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    to: patient_email,
                    patient_name,
                    appointments: appointments.map(apt => ({
                        date: new Date(apt.start_time).toLocaleDateString(),
                        time: new Date(apt.start_time).toLocaleTimeString(),
                        service: service.name,
                        location
                    })),
                    errors
                })
            });
        }

        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                success: true,
                recurring_group_id: recurringGroup.id,
                total_requested: appointmentDates.length,
                total_created: appointments.length,
                total_failed: errors.length,
                appointments: appointments.map(apt => ({
                    id: apt.id,
                    date: new Date(apt.start_time).toLocaleDateString(),
                    time: new Date(apt.start_time).toLocaleTimeString(),
                    status: apt.status
                })),
                errors
            })
        };

    } catch (error) {
        console.error('Recurring appointments error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to create recurring appointments',
                details: error.message 
            })
        };
    }
};

// Generate recurring dates based on pattern
function generateRecurringDates(options) {
    const {
        start_date,
        recurrence_pattern,
        recurrence_interval,
        recurrence_days,
        recurrence_end_type,
        recurrence_count,
        recurrence_end_date
    } = options;

    const dates = [];
    let currentDate = new Date(start_date);
    let count = 0;
    const maxCount = recurrence_end_type === 'count' ? recurrence_count : 365; // Max 1 year
    const endDate = recurrence_end_type === 'date' ? new Date(recurrence_end_date) : null;

    // Always include the start date
    dates.push(currentDate.toISOString().split('T')[0]);
    count++;

    while (count < maxCount) {
        // Calculate next date based on pattern
        switch (recurrence_pattern) {
            case 'daily':
                currentDate.setDate(currentDate.getDate() + recurrence_interval);
                break;

            case 'weekly':
                if (recurrence_days && recurrence_days.length > 0) {
                    // Find next occurrence based on selected days
                    let daysToAdd = 0;
                    let foundNext = false;
                    
                    for (let i = 1; i <= 7 * recurrence_interval; i++) {
                        const nextDate = new Date(currentDate);
                        nextDate.setDate(currentDate.getDate() + i);
                        
                        if (recurrence_days.includes(nextDate.getDay())) {
                            currentDate = nextDate;
                            foundNext = true;
                            break;
                        }
                    }
                    
                    if (!foundNext) {
                        // Skip to next week
                        currentDate.setDate(currentDate.getDate() + 7 * recurrence_interval);
                    }
                } else {
                    // Same day each week
                    currentDate.setDate(currentDate.getDate() + 7 * recurrence_interval);
                }
                break;

            case 'biweekly':
                currentDate.setDate(currentDate.getDate() + 14 * recurrence_interval);
                break;

            case 'monthly':
                // Try to maintain the same day of month
                const targetDay = currentDate.getDate();
                currentDate.setMonth(currentDate.getMonth() + recurrence_interval);
                
                // Handle months with fewer days
                if (currentDate.getDate() !== targetDay) {
                    currentDate.setDate(0); // Last day of previous month
                }
                break;

            default:
                throw new Error('Invalid recurrence pattern');
        }

        // Check end conditions
        if (endDate && currentDate > endDate) {
            break;
        }

        // Add to dates array
        dates.push(currentDate.toISOString().split('T')[0]);
        count++;
    }

    return dates;
}