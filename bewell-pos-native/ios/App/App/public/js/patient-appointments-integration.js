// Patient Appointments Integration for Master Patient Database
console.log('Patient Appointments Integration loading...');

// Load appointments for a patient
window.loadPatientAppointments = async function(patientId) {
    console.log('Loading appointments for patient:', patientId);
    const container = document.getElementById(`patient-appointments-${patientId}`);
    
    if (!container) {
        console.error('Appointments container not found');
        return;
    }
    
    // Show loading state
    container.innerHTML = '<div style="text-align: center; padding: 20px;"><i class="fas fa-spinner fa-spin"></i> Loading appointments...</div>';
    
    try {
        // Fetch appointments for this patient
        const { data: appointments, error } = await supabase
            .from('appointments')
            .select('*')
            .eq('patient_id', patientId)
            .order('start_time', { ascending: false });
        
        if (error) throw error;
        
        console.log('Appointments loaded:', appointments);
        
        // Render appointments
        if (!appointments || appointments.length === 0) {
            container.innerHTML = `
                <div style="padding: 20px; text-align: center; color: #657;">
                    <p>No appointments found for this patient.</p>
                    <button class="btn btn-primary" style="margin-top: 10px;" onclick="createAppointmentForPatient('${patientId}')">
                        <i class="fas fa-plus"></i> Schedule Appointment
                    </button>
                </div>
            `;
        } else {
            let html = `
                <div style="margin-bottom: 15px; display: flex; justify-content: space-between; align-items: center;">
                    <h5 style="margin: 0; color: #4b5563;">Appointments (${appointments.length})</h5>
                    <button class="btn btn-primary btn-small" onclick="createAppointmentForPatient('${patientId}')">
                        <i class="fas fa-plus"></i> New Appointment
                    </button>
                </div>
                <div style="max-height: 400px; overflow-y: auto;">
            `;
            
            appointments.forEach(apt => {
                const startTime = new Date(apt.start_time);
                const endTime = new Date(apt.end_time);
                const isPast = startTime < new Date();
                const statusColor = getStatusColor(apt.status);
                
                html += `
                    <div class="appointment-card" style="background: white; border: 1px solid #e5e7eb; border-radius: 8px; padding: 15px; margin-bottom: 10px; ${isPast ? 'opacity: 0.7;' : ''}">
                        <div style="display: flex; justify-content: space-between; align-items: start;">
                            <div style="flex: 1;">
                                <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 8px;">
                                    <span style="font-weight: 600; color: #1f2937;">
                                        ${startTime.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}
                                    </span>
                                    <span style="background: ${statusColor.bg}; color: ${statusColor.text}; padding: 2px 8px; border-radius: 12px; font-size: 12px; font-weight: 500;">
                                        ${apt.status}
                                    </span>
                                </div>
                                <div style="color: #4b5563; font-size: 14px;">
                                    <div><i class="fas fa-clock"></i> ${startTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} - ${endTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</div>
                                    <div><i class="fas fa-user-md"></i> ${apt.provider || 'No provider'}</div>
                                    <div><i class="fas fa-heartbeat"></i> ${apt.service_name || apt.service_key || 'No service'}</div>
                                    <div><i class="fas fa-map-marker-alt"></i> ${apt.location || 'No location'}</div>
                                    ${apt.notes ? `<div style="margin-top: 5px;"><i class="fas fa-sticky-note"></i> ${apt.notes}</div>` : ''}
                                </div>
                            </div>
                            <div style="display: flex; flex-direction: column; gap: 5px;">
                                <button class="btn btn-small" style="background: #6B46C1; color: white;" onclick="editAppointment('${apt.id}')">
                                    <i class="fas fa-edit"></i> Edit
                                </button>
                                ${!isPast ? `
                                    <button class="btn btn-small" style="background: #dc3545; color: white;" onclick="cancelAppointment('${apt.id}')">
                                        <i class="fas fa-times"></i> Cancel
                                    </button>
                                ` : ''}
                            </div>
                        </div>
                    </div>
                `;
            });
            
            html += '</div>';
            container.innerHTML = html;
        }
        
    } catch (error) {
        console.error('Error loading appointments:', error);
        container.innerHTML = `
            <div style="padding: 20px; text-align: center; color: #dc3545;">
                <i class="fas fa-exclamation-triangle"></i> Error loading appointments
                <div style="font-size: 14px; margin-top: 5px;">${error.message}</div>
            </div>
        `;
    }
};

// Get status color
function getStatusColor(status) {
    switch(status) {
        case 'scheduled':
            return { bg: '#d1fae5', text: '#065f46' };
        case 'confirmed':
            return { bg: '#dbeafe', text: '#1e40af' };
        case 'completed':
            return { bg: '#e5e7eb', text: '#374151' };
        case 'cancelled':
        case 'canceled':
            return { bg: '#fee2e2', text: '#991b1b' };
        case 'no_show':
            return { bg: '#fef3c7', text: '#92400e' };
        default:
            return { bg: '#f3f4f6', text: '#4b5563' };
    }
}

// Create appointment for specific patient
window.createAppointmentForPatient = function(patientId) {
    // Get patient info
    const patient = window.allPatients?.find(p => p.id === patientId);
    if (!patient) {
        alert('Patient not found');
        return;
    }
    
    // Open calendar in new tab with patient pre-selected
    const patientName = `${patient.first_name} ${patient.last_name}`;
    const params = new URLSearchParams({
        patient_id: patientId,
        patient_name: patientName,
        action: 'new_appointment'
    });
    
    window.open(`patient-calendar.html?${params.toString()}`, '_blank');
};

// Edit appointment
window.editAppointment = function(appointmentId) {
    // Open calendar with appointment selected
    const params = new URLSearchParams({
        appointment_id: appointmentId,
        action: 'edit_appointment'
    });
    
    window.open(`patient-calendar.html?${params.toString()}`, '_blank');
};

// Cancel appointment
window.cancelAppointment = async function(appointmentId) {
    if (!confirm('Are you sure you want to cancel this appointment?')) {
        return;
    }
    
    try {
        const { error } = await supabase
            .from('appointments')
            .update({ status: 'cancelled' })
            .eq('id', appointmentId);
        
        if (error) throw error;
        
        // Reload appointments for the current patient
        const expandedRow = document.querySelector('.expanded-row.show');
        if (expandedRow) {
            const patientId = expandedRow.id.replace('expanded-', '');
            loadPatientAppointments(patientId);
        }
        
        if (window.showToast) {
            showToast('Appointment cancelled successfully', 'success');
        }
        
    } catch (error) {
        console.error('Error cancelling appointment:', error);
        alert('Failed to cancel appointment: ' + error.message);
    }
};

// Add appointments calendar view
window.showAppointmentsCalendar = function(patientId) {
    const patient = window.allPatients?.find(p => p.id === patientId);
    if (!patient) return;
    
    // Create modal for calendar view
    const modal = document.createElement('div');
    modal.innerHTML = `
        <div class="modal show" style="display: flex;">
            <div class="modal-content" style="max-width: 90%; width: 1200px; height: 80vh;">
                <div class="modal-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                    <h2>Appointments Calendar - ${patient.first_name} ${patient.last_name}</h2>
                    <button class="btn" style="background: #6b7280; color: white;" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i> Close
                    </button>
                </div>
                <div id="appointmentCalendarView" style="height: calc(100% - 60px); overflow: auto;">
                    <iframe src="patient-calendar.html?patient_id=${patientId}&view=month" 
                            style="width: 100%; height: 100%; border: none; border-radius: 8px;">
                    </iframe>
                </div>
            </div>
        </div>
    `;
    document.body.appendChild(modal);
};

// Get next appointment summary for patient info display
window.getNextAppointmentSummary = async function(patientId) {
    try {
        // Fetch upcoming appointments for this patient
        const { data: appointments, error } = await supabase
            .from('appointments')
            .select('*')
            .eq('patient_id', patientId)
            .gte('start_time', new Date().toISOString())
            .order('start_time', { ascending: true })
            .limit(1);
        
        if (error) throw error;
        
        if (!appointments || appointments.length === 0) {
            return '<span style="color: #657; font-style: italic;">No upcoming appointments</span>';
        }
        
        const appointment = appointments[0];
        const appointmentDate = new Date(appointment.start_time);
        const now = new Date();
        
        // Calculate time until appointment
        const timeDiff = appointmentDate - now;
        const daysDiff = Math.ceil(timeDiff / (1000 * 60 * 60 * 24));
        
        let timeText = '';
        if (daysDiff === 0) {
            timeText = 'Today';
        } else if (daysDiff === 1) {
            timeText = 'Tomorrow';
        } else if (daysDiff > 0) {
            timeText = `in ${daysDiff} days`;
        } else {
            timeText = 'Past due';
        }
        
        const dateStr = appointmentDate.toLocaleDateString();
        const timeStr = appointmentDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        return `
            <div style="color: #059669; font-weight: 600;">
                ${dateStr} at ${timeStr}
                <span style="color: #6b7280; font-weight: normal;">(${timeText})</span>
            </div>
            ${appointment.service_type ? `<div style="font-size: 0.9rem; color: #4b5563; margin-top: 2px;">${appointment.service_type}</div>` : ''}
            ${appointment.practitioner ? `<div style="font-size: 0.85rem; color: #6b7280;">with ${appointment.practitioner}</div>` : ''}
        `;
        
    } catch (error) {
        console.error('Error loading next appointment:', error);
        return '<span style="color: #ef4444;">Error loading appointment</span>';
    }
};

console.log('Patient Appointments Integration loaded!');