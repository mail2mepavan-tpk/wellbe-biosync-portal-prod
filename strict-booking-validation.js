// Strict Double-Booking Prevention
// This completely blocks double bookings for online and front desk systems

(function() {
    'use strict';
    
    console.log('Strict booking validation loaded');
    
    // Global function to check if a time slot is available
    window.isTimeSlotAvailable = async function(startTime, endTime, provider, location, excludeAppointmentId = null) {
        try {
            const startISO = startTime.toISOString();
            const endISO = endTime.toISOString();
            
            // Build query for existing appointments
            let query = window.supabase
                .from('appointments')
                .select('*')
                .in('status', ['confirmed', 'pending', 'approved']) // Only active statuses
                .neq('status', 'cancelled');
            
            // Location filter
            if (location) {
                query = query.eq('location', location);
            }
            
            // Provider filter - STRICT for provider-specific bookings
            if (provider && provider !== '') {
                query = query.eq('provider', provider);
            }
            
            // Exclude specific appointment (for editing)
            if (excludeAppointmentId) {
                query = query.neq('id', excludeAppointmentId);
            }
            
            const { data: appointments, error } = await query;
            
            if (error) {
                console.error('Error checking availability:', error);
                return false; // Block booking on error for safety
            }
            
            // Check for ANY overlap
            const hasConflict = appointments.some(apt => {
                const aptStart = new Date(apt.start_time);
                const aptEnd = new Date(apt.end_time);
                
                // Check if there's ANY time overlap
                // New appointment starts before existing ends AND new appointment ends after existing starts
                return (startTime < aptEnd && endTime > aptStart);
            });
            
            console.log('Availability check:', {
                startTime: startISO,
                endTime: endISO,
                provider,
                location,
                hasConflict,
                conflictCount: appointments.filter(apt => {
                    const aptStart = new Date(apt.start_time);
                    const aptEnd = new Date(apt.end_time);
                    return (startTime < aptEnd && endTime > aptStart);
                }).length
            });
            
            return !hasConflict; // Return true if available, false if conflict
        } catch (error) {
            console.error('Error in availability check:', error);
            return false; // Block booking on error
        }
    };
    
    // Strict validation for online booking
    window.validateOnlineBooking = async function(bookingData) {
        try {
            const { date, time, duration, provider, location, service } = bookingData;
            
            // Create start and end times
            const startTime = new Date(`${date}T${time}`);
            const endTime = new Date(startTime);
            endTime.setMinutes(endTime.getMinutes() + (duration || 60));
            
            // Check availability
            const isAvailable = await window.isTimeSlotAvailable(
                startTime, 
                endTime, 
                provider, 
                location
            );
            
            if (!isAvailable) {
                return {
                    valid: false,
                    error: 'This time slot is no longer available. Please select a different time.'
                };
            }
            
            return { valid: true };
        } catch (error) {
            console.error('Booking validation error:', error);
            return {
                valid: false,
                error: 'Unable to validate booking availability. Please try again.'
            };
        }
    };
    
    // Override save function for STRICT blocking
    const originalSaveModalAppointment = window.saveModalAppointment;
    
    window.saveModalAppointment = async function(forPayment = false) {
        console.log('Strict validation before saving...');
        
        // Get appointment details
        const date = document.getElementById('modalAppointmentDate')?.value;
        const time = document.getElementById('modalAppointmentTime')?.value;
        const provider = document.getElementById('modalProviderSelect')?.value;
        const duration = parseInt(document.getElementById('modalDurationSelect')?.value) || 60;
        const location = localStorage.getItem('userLocation') || 'birmingham';
        
        if (!date || !time) {
            alert('Please select a date and time');
            return null;
        }
        
        // Create start and end times
        const startTime = new Date(`${date}T${time}`);
        const endTime = new Date(startTime);
        endTime.setMinutes(endTime.getMinutes() + duration);
        
        // STRICT availability check
        const isAvailable = await window.isTimeSlotAvailable(
            startTime, 
            endTime, 
            provider, 
            location
        );
        
        if (!isAvailable) {
            // HARD BLOCK - No override allowed
            alert('This time slot is not available. Please select a different time.');
            
            // Refresh calendar to show updated availability
            if (window.updateCalendarDisplay) {
                window.updateCalendarDisplay();
            }
            
            return null; // Block the booking
        }
        
        // Continue with original save if available
        return originalSaveModalAppointment.call(this, forPayment);
    };
    
    // Function to get available time slots for a date
    window.getAvailableTimeSlots = async function(date, provider, location, duration = 60) {
        try {
            const slots = [];
            const startOfDay = new Date(date);
            startOfDay.setHours(8, 0, 0, 0); // 8 AM
            const endOfDay = new Date(date);
            endOfDay.setHours(18, 0, 0, 0); // 6 PM
            
            // Get all appointments for the day
            let query = window.supabase
                .from('appointments')
                .select('*')
                .gte('start_time', startOfDay.toISOString())
                .lt('start_time', endOfDay.toISOString())
                .in('status', ['confirmed', 'pending', 'approved'])
                .neq('status', 'cancelled');
            
            if (location) {
                query = query.eq('location', location);
            }
            
            if (provider && provider !== '') {
                query = query.eq('provider', provider);
            }
            
            const { data: appointments, error } = await query;
            
            if (error) {
                console.error('Error getting appointments:', error);
                return slots;
            }
            
            // Check each hour slot
            for (let hour = 8; hour < 18; hour++) {
                const slotStart = new Date(date);
                slotStart.setHours(hour, 0, 0, 0);
                const slotEnd = new Date(slotStart);
                slotEnd.setMinutes(slotEnd.getMinutes() + duration);
                
                // Check if this slot conflicts with any appointment
                const hasConflict = appointments.some(apt => {
                    const aptStart = new Date(apt.start_time);
                    const aptEnd = new Date(apt.end_time);
                    return (slotStart < aptEnd && slotEnd > aptStart);
                });
                
                if (!hasConflict) {
                    slots.push({
                        time: `${hour.toString().padStart(2, '0')}:00`,
                        display: `${hour > 12 ? hour - 12 : hour}:00 ${hour >= 12 ? 'PM' : 'AM'}`,
                        available: true
                    });
                }
            }
            
            return slots;
        } catch (error) {
            console.error('Error getting available slots:', error);
            return [];
        }
    };
    
    // Update time slot visuals to show unavailable slots
    window.updateStrictTimeSlotVisuals = function() {
        const appointments = window.appointments || [];
        
        // Reset all time slots
        document.querySelectorAll('.time-slot').forEach(slot => {
            slot.classList.remove('unavailable', 'has-appointment');
            // Remove click handler for unavailable slots
            const originalOnclick = slot.onclick;
            slot.dataset.originalOnclick = originalOnclick;
        });
        
        // Mark slots as unavailable
        appointments.forEach(appointment => {
            if (appointment.status === 'cancelled') return;
            
            const startTime = new Date(appointment.start_time);
            const endTime = new Date(appointment.end_time);
            const date = window.getLocalDateString(startTime);
            
            // Find affected time slots
            const dayColumn = document.querySelector(`[data-date="${date}"]`);
            if (dayColumn) {
                const timeSlots = dayColumn.querySelectorAll('.time-slot');
                
                // Calculate affected hours
                const startHour = startTime.getHours();
                const endHour = Math.ceil(endTime.getHours() + endTime.getMinutes() / 60);
                
                for (let hour = startHour; hour < endHour && hour <= 18; hour++) {
                    const slotIndex = hour - 8; // 8 AM is index 0
                    if (timeSlots[slotIndex]) {
                        timeSlots[slotIndex].classList.add('unavailable');
                        // Disable clicking on unavailable slots
                        timeSlots[slotIndex].onclick = function(e) {
                            e.preventDefault();
                            alert('This time slot is not available.');
                        };
                        timeSlots[slotIndex].style.cursor = 'not-allowed';
                        timeSlots[slotIndex].title = 'This time slot is not available';
                    }
                }
            }
        });
    };
    
    // Hook into display appointments
    const originalDisplayAppointments = window.displayAppointments;
    if (originalDisplayAppointments) {
        window.displayAppointments = function() {
            originalDisplayAppointments.call(this);
            window.updateStrictTimeSlotVisuals();
        };
    }
    
    // Add strict styling
    const style = document.createElement('style');
    style.textContent = `
        .time-slot.unavailable {
            background-color: #f8d7da !important;
            cursor: not-allowed !important;
            opacity: 0.7;
        }
        .time-slot.unavailable:hover {
            background-color: #f5c6cb !important;
        }
        .time-slot.unavailable::after {
            content: 'Booked';
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            color: #721c24;
            font-weight: bold;
            font-size: 0.8em;
        }
    `;
    document.head.appendChild(style);
    
    console.log('Strict booking validation active - double booking completely blocked');
})();