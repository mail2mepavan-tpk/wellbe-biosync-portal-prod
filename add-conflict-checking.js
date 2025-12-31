// Conflict Checking Enhancement for Front Desk Booking
// This adds double-booking prevention to the booking system

(function() {
    'use strict';
    
    console.log('Adding conflict checking to booking system...');
    
    // Check if there's a conflict with existing appointments
    window.checkAppointmentConflict = async function(startTime, endTime, provider, excludeAppointmentId = null) {
        try {
            const startISO = startTime.toISOString();
            const endISO = endTime.toISOString();
            
            // Build query
            let query = window.supabase
                .from('appointments')
                .select('*')
                .neq('status', 'cancelled'); // Ignore cancelled appointments
            
            // Exclude a specific appointment (for editing)
            if (excludeAppointmentId) {
                query = query.neq('id', excludeAppointmentId);
            }
            
            // Get all appointments for the day
            const startOfDay = new Date(startTime);
            startOfDay.setHours(0, 0, 0, 0);
            const endOfDay = new Date(startTime);
            endOfDay.setHours(23, 59, 59, 999);
            
            query = query
                .gte('start_time', startOfDay.toISOString())
                .lte('start_time', endOfDay.toISOString());
            
            // If specific provider selected, check only their appointments
            if (provider) {
                query = query.eq('provider', provider);
            }
            
            const { data: appointments, error } = await query;
            
            if (error) {
                console.error('Error checking conflicts:', error);
                return { hasConflict: false, conflicts: [] }; // Allow booking on error
            }
            
            // Check for overlaps
            const conflicts = appointments.filter(apt => {
                const aptStart = new Date(apt.start_time);
                const aptEnd = new Date(apt.end_time);
                
                // Check if times overlap
                return (startTime < aptEnd && endTime > aptStart);
            });
            
            if (conflicts.length > 0) {
                console.log('Conflicts found:', conflicts);
            }
            
            return {
                hasConflict: conflicts.length > 0,
                conflicts: conflicts
            };
        } catch (error) {
            console.error('Error in conflict check:', error);
            return { hasConflict: false, conflicts: [] };
        }
    };
    
    // Override the save function to add conflict checking
    const originalSaveModalAppointment = window.saveModalAppointment;
    
    window.saveModalAppointment = async function(forPayment = false) {
        console.log('Enhanced save with conflict checking...');
        
        // Get appointment details
        const date = document.getElementById('modalAppointmentDate').value;
        const time = document.getElementById('modalAppointmentTime').value;
        const provider = document.getElementById('modalProviderSelect').value;
        const duration = parseInt(document.getElementById('modalDurationSelect').value);
        
        if (!date || !time) {
            return originalSaveModalAppointment.call(this, forPayment);
        }
        
        // Create start and end times
        const startTime = new Date(`${date}T${time}`);
        const endTime = new Date(startTime);
        endTime.setMinutes(endTime.getMinutes() + duration);
        
        // Check for conflicts
        const { hasConflict, conflicts } = await window.checkAppointmentConflict(startTime, endTime, provider);
        
        if (hasConflict) {
            // Show conflict warning
            let message = 'This time slot has conflicts:\n\n';
            conflicts.forEach(conflict => {
                const conflictStart = new Date(conflict.start_time);
                const timeStr = conflictStart.toLocaleTimeString('en-US', { 
                    hour: 'numeric', 
                    minute: '2-digit', 
                    hour12: true 
                });
                message += `• ${conflict.service_name || 'Service'} at ${timeStr}`;
                if (conflict.patient_name) {
                    message += ` - ${conflict.patient_name}`;
                }
                message += '\n';
            });
            message += '\nDo you want to continue with the booking anyway?';
            
            if (!confirm(message)) {
                return null; // Cancel booking
            }
        }
        
        // Continue with original save
        return originalSaveModalAppointment.call(this, forPayment);
    };
    
    // Visual indicator for booked slots
    window.updateTimeSlotVisuals = function() {
        const appointments = window.appointments || [];
        
        // Reset all time slots
        document.querySelectorAll('.time-slot').forEach(slot => {
            slot.classList.remove('has-appointment', 'partially-booked');
        });
        
        // Mark slots with appointments
        appointments.forEach(appointment => {
            const startTime = new Date(appointment.start_time);
            const date = window.getLocalDateString(startTime);
            const hour = startTime.getHours();
            
            // Find the time slot
            const dayColumn = document.querySelector(`[data-date="${date}"]`);
            if (dayColumn) {
                const timeSlots = dayColumn.querySelectorAll('.time-slot');
                const slotIndex = hour - 8; // 8 AM is index 0
                if (timeSlots[slotIndex]) {
                    timeSlots[slotIndex].classList.add('has-appointment');
                }
            }
        });
    };
    
    // Hook into the display appointments function
    const originalDisplayAppointments = window.displayAppointments;
    if (originalDisplayAppointments) {
        window.displayAppointments = function() {
            originalDisplayAppointments.call(this);
            window.updateTimeSlotVisuals();
        };
    }
    
    // Add CSS for visual indicators
    const style = document.createElement('style');
    style.textContent = `
        .time-slot.has-appointment {
            background-color: rgba(220, 53, 69, 0.1);
            cursor: not-allowed;
        }
        .time-slot.has-appointment:hover {
            background-color: rgba(220, 53, 69, 0.2);
        }
        .time-slot.partially-booked {
            background-color: rgba(255, 193, 7, 0.1);
        }
    `;
    document.head.appendChild(style);
    
    console.log('Conflict checking enhancement loaded!');
})();