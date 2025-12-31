// check-appointment-availability.js
// Real-time availability checking to prevent double-booking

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
            service_id, 
            location, 
            start_time, 
            duration_minutes,
            staff_member_id,
            appointment_id // For updates, exclude self from conflict check
        } = body;

        // Validate required fields
        if (!service_id || !location || !start_time || !duration_minutes) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    error: 'Missing required fields',
                    required: ['service_id', 'location', 'start_time', 'duration_minutes']
                })
            };
        }

        // Get service details and booking rules
        const { data: service, error: serviceError } = await supabase
            .from('services')
            .select('*')
            .eq('id', service_id)
            .single();

        if (serviceError || !service) {
            return {
                statusCode: 404,
                headers,
                body: JSON.stringify({ error: 'Service not found' })
            };
        }

        // Check if location is valid for this service
        if (!service.locations || !service.locations.includes(location)) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    error: 'Service not available at this location',
                    available_locations: service.locations
                })
            };
        }

        // Check booking notice requirement
        const now = new Date();
        const appointmentTime = new Date(start_time);
        const hoursUntilAppointment = (appointmentTime - now) / (1000 * 60 * 60);
        
        if (hoursUntilAppointment < service.booking_notice_hours) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    error: `This service requires ${service.booking_notice_hours} hours advance notice`,
                    earliest_available: new Date(now.getTime() + service.booking_notice_hours * 60 * 60 * 1000)
                })
            };
        }

        // Check maximum advance booking
        const daysInAdvance = hoursUntilAppointment / 24;
        if (daysInAdvance > service.max_advance_days) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    error: `Cannot book more than ${service.max_advance_days} days in advance`
                })
            };
        }

        // Calculate end time with buffers
        const totalDuration = duration_minutes + 
            (service.buffer_before_minutes || 0) + 
            (service.buffer_after_minutes || 0);
        const endTime = new Date(appointmentTime);
        endTime.setMinutes(endTime.getMinutes() + totalDuration);

        // Check business hours
        const dayOfWeek = appointmentTime.getDay();
        const appointmentTimeStr = appointmentTime.toTimeString().slice(0, 5);
        const endTimeStr = endTime.toTimeString().slice(0, 5);

        const { data: businessHours, error: hoursError } = await supabase
            .from('business_hours')
            .select('*')
            .eq('location', location)
            .eq('day_of_week', dayOfWeek)
            .single();

        if (hoursError || !businessHours || businessHours.is_closed) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'Business is closed on this day' })
            };
        }

        if (appointmentTimeStr < businessHours.open_time || endTimeStr > businessHours.close_time) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ 
                    error: 'Appointment time is outside business hours',
                    business_hours: {
                        open: businessHours.open_time,
                        close: businessHours.close_time
                    }
                })
            };
        }

        // Get available staff for this service
        const { data: availableStaff, error: staffError } = await supabase
            .from('staff_members')
            .select('id, first_name, last_name')
            .eq('is_active', true)
            .contains('locations', [location])
            .contains('services', [service_id]);

        if (staffError || !availableStaff || availableStaff.length === 0) {
            return {
                statusCode: 400,
                headers,
                body: JSON.stringify({ error: 'No staff available for this service at this location' })
            };
        }

        // Filter staff by availability
        const staffIds = availableStaff.map(s => s.id);
        const availableStaffForTime = [];

        for (const staff of availableStaff) {
            // Check staff schedule
            const { data: schedule, error: scheduleError } = await supabase
                .from('staff_availability')
                .select('*')
                .eq('staff_member_id', staff.id)
                .eq('location', location)
                .eq('day_of_week', dayOfWeek)
                .eq('is_available', true)
                .single();

            if (!scheduleError && schedule && 
                appointmentTimeStr >= schedule.start_time && 
                endTimeStr <= schedule.end_time) {
                
                // Check for time off
                const { data: timeOff, error: timeOffError } = await supabase
                    .from('staff_time_off')
                    .select('*')
                    .eq('staff_member_id', staff.id)
                    .eq('is_approved', true)
                    .lte('start_date', appointmentTime.toISOString().split('T')[0])
                    .gte('end_date', appointmentTime.toISOString().split('T')[0]);

                if (!timeOffError && (!timeOff || timeOff.length === 0)) {
                    // Check for conflicts with existing appointments
                    let conflictQuery = supabase
                        .from('appointments')
                        .select('id, start_time, end_time')
                        .eq('staff_member_id', staff.id)
                        .in('status', ['scheduled', 'confirmed', 'in_progress', 'pending_payment']);

                    // Exclude current appointment if updating
                    if (appointment_id) {
                        conflictQuery = conflictQuery.neq('id', appointment_id);
                    }

                    const { data: conflicts, error: conflictError } = await conflictQuery;

                    let hasConflict = false;
                    if (!conflictError && conflicts) {
                        hasConflict = conflicts.some(apt => {
                            const aptStart = new Date(apt.start_time);
                            const aptEnd = new Date(apt.end_time);
                            return (appointmentTime < aptEnd && endTime > aptStart);
                        });
                    }

                    if (!hasConflict) {
                        availableStaffForTime.push({
                            id: staff.id,
                            name: `${staff.first_name} ${staff.last_name}`
                        });
                    }
                }
            }
        }

        // If specific staff requested, check if they're available
        if (staff_member_id) {
            const requestedStaffAvailable = availableStaffForTime.some(s => s.id === staff_member_id);
            if (!requestedStaffAvailable) {
                return {
                    statusCode: 200,
                    headers,
                    body: JSON.stringify({
                        available: false,
                        reason: 'Requested staff member is not available at this time',
                        available_staff: availableStaffForTime
                    })
                };
            }
        }

        // Check service capacity limits
        if (service.max_daily_bookings) {
            const startOfDay = new Date(appointmentTime);
            startOfDay.setHours(0, 0, 0, 0);
            const endOfDay = new Date(appointmentTime);
            endOfDay.setHours(23, 59, 59, 999);

            const { data: dailyBookings, error: dailyError } = await supabase
                .from('appointments')
                .select('id')
                .eq('service_id', service_id)
                .eq('location', location)
                .gte('start_time', startOfDay.toISOString())
                .lte('start_time', endOfDay.toISOString())
                .in('status', ['scheduled', 'confirmed']);

            if (!dailyError && dailyBookings && dailyBookings.length >= service.max_daily_bookings) {
                return {
                    statusCode: 200,
                    headers,
                    body: JSON.stringify({
                        available: false,
                        reason: `Maximum daily bookings (${service.max_daily_bookings}) reached for this service`
                    })
                };
            }
        }

        // All checks passed!
        return {
            statusCode: 200,
            headers,
            body: JSON.stringify({
                available: true,
                available_staff: availableStaffForTime,
                service_details: {
                    name: service.name,
                    price: service.price,
                    member_price: service.member_price,
                    duration: duration_minutes,
                    requires_deposit: service.requires_deposit,
                    deposit_amount: service.deposit_amount,
                    deposit_type: service.deposit_type
                },
                booking_window: {
                    start_time: start_time,
                    end_time: endTime.toISOString(),
                    total_duration: totalDuration
                }
            })
        };

    } catch (error) {
        console.error('Availability check error:', error);
        return {
            statusCode: 500,
            headers,
            body: JSON.stringify({ 
                error: 'Failed to check availability',
                details: error.message 
            })
        };
    }
};