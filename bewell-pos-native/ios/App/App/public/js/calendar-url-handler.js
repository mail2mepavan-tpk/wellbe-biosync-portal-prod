// Handle URL parameters for patient calendar
console.log('Calendar URL handler loading...');

// Check URL parameters on load
window.addEventListener('load', function() {
    const urlParams = new URLSearchParams(window.location.search);
    
    // Check if we have a patient_id parameter
    const patientId = urlParams.get('patient_id');
    const patientName = urlParams.get('patient_name');
    const action = urlParams.get('action');
    const appointmentId = urlParams.get('appointment_id');
    const view = urlParams.get('view');
    
    console.log('URL Parameters:', {
        patientId,
        patientName,
        action,
        appointmentId,
        view
    });
    
    // Set view if specified
    if (view && typeof setView === 'function') {
        setTimeout(() => {
            setView(view);
        }, 500);
    }
    
    // Handle actions
    if (action === 'new_appointment' && patientId) {
        // Wait for calendar to load then open new appointment modal
        setTimeout(() => {
            console.log('Opening new appointment modal for patient:', patientName);
            
            // Try to open modal
            if (typeof openModal === 'function') {
                // Get today's date and current time
                const now = new Date();
                const date = now.toISOString().split('T')[0];
                const hours = now.getHours();
                const minutes = Math.ceil(now.getMinutes() / 15) * 15; // Round to nearest 15 min
                const time = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
                
                openModal(date, time);
                
                // Pre-fill patient information
                setTimeout(() => {
                    const searchInput = document.getElementById('patientSearch');
                    const hiddenField = document.getElementById('patientId');
                    
                    if (searchInput && patientName) {
                        searchInput.value = patientName;
                        searchInput.setAttribute('data-patient-id', patientId);
                        searchInput.style.backgroundColor = '#e6ffe6'; // Light green to show it's pre-filled
                    }
                    
                    if (hiddenField) {
                        hiddenField.value = patientId;
                    }
                    
                    console.log('Patient pre-filled:', patientName);
                }, 300);
            }
        }, 1000);
        
    } else if (action === 'edit_appointment' && appointmentId) {
        // Wait for calendar to load then edit appointment
        setTimeout(async () => {
            console.log('Loading appointment for editing:', appointmentId);
            
            // Fetch appointment details
            try {
                const { data: appointment, error } = await supabase
                    .from('appointments')
                    .select('*')
                    .eq('id', appointmentId)
                    .single();
                
                if (error) throw error;
                
                if (appointment && typeof editAppointment === 'function') {
                    // Make sure the appointment is in view
                    const startDate = new Date(appointment.start_time);
                    currentDate = startDate;
                    await loadAppointments();
                    renderCalendar();
                    
                    // Open edit modal
                    setTimeout(() => {
                        editAppointment(appointmentId);
                    }, 500);
                }
            } catch (error) {
                console.error('Error loading appointment:', error);
                alert('Failed to load appointment for editing');
            }
        }, 1000);
    }
    
    // If patient_id is provided, highlight appointments for this patient
    if (patientId && !action) {
        setTimeout(() => {
            highlightPatientAppointments(patientId);
        }, 1500);
    }
});

// Highlight appointments for a specific patient
function highlightPatientAppointments(patientId) {
    console.log('Highlighting appointments for patient:', patientId);
    
    // Find all appointment slots
    const appointmentSlots = document.querySelectorAll('.appointment-slot');
    
    appointmentSlots.forEach(slot => {
        // Check if this appointment belongs to the patient
        // This assumes appointments have a data attribute or we can check the appointment data
        const appointment = window.appointments?.find(apt => 
            slot.getAttribute('data-appointment-id') === apt.id
        );
        
        if (appointment && appointment.patient_id === patientId) {
            // Highlight this appointment
            slot.style.border = '3px solid #10b981';
            slot.style.boxShadow = '0 0 10px rgba(16, 185, 129, 0.3)';
            
            // Add a badge
            if (!slot.querySelector('.patient-highlight-badge')) {
                const badge = document.createElement('div');
                badge.className = 'patient-highlight-badge';
                badge.style.cssText = `
                    position: absolute;
                    top: -8px;
                    right: -8px;
                    background: #10b981;
                    color: white;
                    border-radius: 50%;
                    width: 20px;
                    height: 20px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 12px;
                    font-weight: bold;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.2);
                `;
                badge.innerHTML = '<i class="fas fa-star"></i>';
                slot.style.position = 'relative';
                slot.appendChild(badge);
            }
        }
    });
}

// Override the appointment slot rendering to add data attributes
if (typeof window.renderAppointmentSlot === 'function') {
    const originalRenderSlot = window.renderAppointmentSlot;
    window.renderAppointmentSlot = function(appointment) {
        const slot = originalRenderSlot(appointment);
        if (slot && appointment.id) {
            slot.setAttribute('data-appointment-id', appointment.id);
        }
        return slot;
    };
}

console.log('Calendar URL handler ready!');