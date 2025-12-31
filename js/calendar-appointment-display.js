// Calendar Appointment Display Enhancement
(function() {
    console.log('Calendar Appointment Display Enhancement loading...');
    
    // Cache for patient data to avoid multiple lookups
    const patientCache = new Map();
    
    // Fetch patient data from master database
    window.fetchPatientData = async function(patientId) {
        if (!patientId) return null;
        
        // Check cache first
        if (patientCache.has(patientId)) {
            return patientCache.get(patientId);
        }
        
        try {
            const { data: patient, error } = await supabase
                .from('master_patients')
                .select('id, first_name, last_name, email, phone')
                .eq('id', patientId)
                .single();
            
            if (error) throw error;
            
            // Cache the result
            if (patient) {
                patientCache.set(patientId, patient);
            }
            
            return patient;
        } catch (error) {
            console.error('Error fetching patient:', error);
            return null;
        }
    };
    
    // Override loadAppointments to fetch patient data
    const originalLoadAppointments = window.loadAppointments;
    window.loadAppointments = async function() {
        await originalLoadAppointments();
        
        // Enhance appointments with patient data
        for (const appointment of appointments) {
            // Skip if using temporary patient ID
            if (!appointment.patient_id || appointment.meta?.is_temp_patient) {
                // Use the patient_name from meta if available
                if (appointment.meta?.patient_name) {
                    appointment.patientDisplayName = appointment.meta.patient_name;
                }
                continue;
            }
            
            // Fetch real patient data
            const patient = await fetchPatientData(appointment.patient_id);
            if (patient) {
                appointment.patientDisplayName = `${patient.first_name} ${patient.last_name}`;
                appointment.patientData = patient;
            } else if (appointment.meta?.patient_name) {
                // Fallback to meta patient name
                appointment.patientDisplayName = appointment.meta.patient_name;
            }
        }
    };
    
    // Override appointment slot rendering to use proper patient names
    const originalRenderAppointmentSlot = window.renderAppointmentSlot;
    if (originalRenderAppointmentSlot) {
        window.renderAppointmentSlot = function(appointment) {
            const slot = originalRenderAppointmentSlot(appointment);
            
            // Update patient name display
            const patientEl = slot.querySelector('.appointment-patient');
            if (patientEl && appointment.patientDisplayName) {
                patientEl.textContent = appointment.patientDisplayName;
            }
            
            return slot;
        };
    }
    
    // Enhanced appointment tooltip
    window.showAppointmentTooltip = function(appointment, element) {
        const existingTooltip = document.getElementById('appointmentTooltip');
        if (existingTooltip) existingTooltip.remove();
        
        const tooltip = document.createElement('div');
        tooltip.id = 'appointmentTooltip';
        tooltip.style.cssText = `
            position: absolute;
            background: white;
            border: 1px solid #e0e0e0;
            border-radius: 8px;
            padding: 1rem;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 1000;
            min-width: 250px;
            font-size: 0.875rem;
        `;
        
        const startTime = new Date(appointment.start_time);
        const endTime = new Date(appointment.end_time);
        
        tooltip.innerHTML = `
            <div style="font-weight: 600; margin-bottom: 0.5rem; font-size: 1rem;">
                ${appointment.patientDisplayName || 'Unknown Patient'}
            </div>
            ${appointment.patientData ? `
                <div style="color: #657; margin-bottom: 0.5rem;">
                    ${appointment.patientData.email || 'No email'}<br>
                    ${appointment.patientData.phone || 'No phone'}
                </div>
            ` : ''}
            <div style="margin-bottom: 0.5rem;">
                <strong>Service:</strong> ${appointment.service_name}<br>
                <strong>Provider:</strong> ${appointment.provider}<br>
                <strong>Time:</strong> ${startTime.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} - 
                ${endTime.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
            </div>
            ${appointment.notes ? `
                <div style="margin-top: 0.5rem; padding-top: 0.5rem; border-top: 1px solid #e0e0e0;">
                    <strong>Notes:</strong> ${appointment.notes}
                </div>
            ` : ''}
            <div style="margin-top: 0.75rem; display: flex; gap: 0.5rem;">
                <button onclick="editAppointment('${appointment.id}')" 
                        style="padding: 0.25rem 0.75rem; background: #6B46C1; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 0.75rem;">
                    Edit
                </button>
                <button onclick="deleteAppointment('${appointment.id}')" 
                        style="padding: 0.25rem 0.75rem; background: #ef4444; color: white; border: none; border-radius: 4px; cursor: pointer; font-size: 0.75rem;">
                    Delete
                </button>
            </div>
        `;
        
        document.body.appendChild(tooltip);
        
        // Position tooltip
        const rect = element.getBoundingClientRect();
        const tooltipRect = tooltip.getBoundingClientRect();
        
        let left = rect.left + (rect.width / 2) - (tooltipRect.width / 2);
        let top = rect.bottom + 5;
        
        // Adjust if tooltip goes off screen
        if (left < 10) left = 10;
        if (left + tooltipRect.width > window.innerWidth - 10) {
            left = window.innerWidth - tooltipRect.width - 10;
        }
        if (top + tooltipRect.height > window.innerHeight - 10) {
            top = rect.top - tooltipRect.height - 5;
        }
        
        tooltip.style.left = left + 'px';
        tooltip.style.top = top + 'px';
        
        // Remove tooltip on mouse leave
        const removeTooltip = () => {
            tooltip.remove();
            element.removeEventListener('mouseleave', removeTooltip);
        };
        element.addEventListener('mouseleave', removeTooltip);
    };
    
    console.log('Calendar Appointment Display Enhancement loaded!');
})();