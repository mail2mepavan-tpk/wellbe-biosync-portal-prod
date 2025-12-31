// Appointment Status Manager - Integrates with accounting and front desk systems
console.log('Appointment Status Manager loading...');

// Status types that match accounting system
const APPOINTMENT_STATUSES = {
    scheduled: { label: 'Scheduled', color: '#6B46C1', icon: 'fa-calendar-check' },
    confirmed: { label: 'Confirmed', color: '#3b82f6', icon: 'fa-check-circle' },
    arrived: { label: 'Arrived', color: '#10b981', icon: 'fa-user-check' },
    seen: { label: 'Seen', color: '#059669', icon: 'fa-check-double' },
    completed: { label: 'Completed', color: '#6b7280', icon: 'fa-circle-check' },
    no_show: { label: 'No Show', color: '#ef4444', icon: 'fa-user-xmark', fee: true },
    cancelled: { label: 'Cancelled', color: '#f97316', icon: 'fa-calendar-xmark' },
    late_cancel: { label: 'Late Cancel', color: '#dc2626', icon: 'fa-clock-rotate-left', fee: true },
    rescheduled: { label: 'Rescheduled', color: '#8b5cf6', icon: 'fa-calendar-days' }
};

// Fee configuration - matches accounting system service types
const APPOINTMENT_FEES = {
    no_show: {
        service_name: 'No-Show Fee',
        default_amount: 50,
        description: 'Missed appointment without notice'
    },
    late_cancel: {
        service_name: 'Late Cancellation Fee',
        default_amount: 25,
        description: 'Cancelled within 24 hours'
    }
};

// Create status update modal
window.showAppointmentStatusModal = async function(appointmentId, currentStatus) {
    console.log('Opening status modal for appointment:', appointmentId);
    
    // Get appointment details
    const { data: appointment, error } = await supabase
        .from('appointments')
        .select('*')
        .eq('id', appointmentId)
        .single();
    
    if (error || !appointment) {
        console.error('Error loading appointment:', error);
        alert('Could not load appointment details');
        return;
    }
    
    // Remove existing modal if any
    const existingModal = document.getElementById('appointment-status-modal');
    if (existingModal) {
        existingModal.remove();
    }
    
    // Create modal
    const modal = document.createElement('div');
    modal.id = 'appointment-status-modal';
    modal.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(0, 0, 0, 0.5);
        z-index: 10000;
        display: flex;
        align-items: center;
        justify-content: center;
    `;
    
    const patientName = appointment.meta?.patient_name || 'Unknown Patient';
    const serviceName = appointment.service_name || appointment.service_key || 'Service';
    const appointmentTime = new Date(appointment.start_time).toLocaleString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
    
    modal.innerHTML = `
        <div style="background: white; border-radius: 12px; width: 90%; max-width: 500px; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);">
            <div style="padding: 20px; border-bottom: 1px solid #e5e7eb;">
                <h2 style="margin: 0; font-size: 1.5rem; color: #1f2937;">Update Appointment Status</h2>
                <p style="margin: 10px 0 0 0; color: #6b7280;">
                    ${patientName} - ${serviceName}<br>
                    ${appointmentTime}
                </p>
            </div>
            
            <div style="padding: 20px;">
                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-bottom: 20px;">
                    ${Object.entries(APPOINTMENT_STATUSES).map(([status, config]) => `
                        <button onclick="selectAppointmentStatus('${status}')" 
                            id="status-btn-${status}"
                            style="padding: 12px; border: 2px solid ${appointment.status === status ? config.color : '#e5e7eb'}; 
                                   background: ${appointment.status === status ? config.color + '20' : 'white'}; 
                                   border-radius: 8px; cursor: pointer; transition: all 0.2s;
                                   display: flex; align-items: center; gap: 8px;">
                            <i class="fas ${config.icon}" style="color: ${config.color};"></i>
                            <span style="flex: 1; text-align: left; font-weight: ${appointment.status === status ? '600' : '400'};">
                                ${config.label}
                            </span>
                            ${config.fee ? '<i class="fas fa-dollar-sign" style="color: #ef4444; font-size: 0.8rem;"></i>' : ''}
                        </button>
                    `).join('')}
                </div>
                
                <div id="fee-section" style="display: none; background: #fef2f2; border: 1px solid #fee2e2; border-radius: 8px; padding: 15px; margin-bottom: 20px;">
                    <h3 style="margin: 0 0 10px 0; color: #dc2626; font-size: 1rem;">
                        <i class="fas fa-exclamation-triangle"></i> Fee Application
                    </h3>
                    <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 10px;">
                        <input type="checkbox" id="apply-fee" checked style="width: 20px; height: 20px;">
                        <label for="apply-fee" style="flex: 1;">Apply missed appointment fee</label>
                        <input type="number" id="fee-amount" value="50" min="0" step="5" 
                            style="width: 80px; padding: 5px; border: 1px solid #e5e7eb; border-radius: 4px;">
                    </div>
                    <textarea id="fee-notes" rows="2" placeholder="Fee notes (optional)" 
                        style="width: 100%; padding: 8px; border: 1px solid #e5e7eb; border-radius: 4px;"></textarea>
                </div>
                
                <div style="margin-bottom: 20px;">
                    <label style="display: block; margin-bottom: 5px; font-weight: 600;">Notes</label>
                    <textarea id="status-notes" rows="3" placeholder="Add notes about this status change..." 
                        style="width: 100%; padding: 8px; border: 1px solid #e5e7eb; border-radius: 4px;"></textarea>
                </div>
                
                <div style="display: flex; gap: 10px; justify-content: flex-end;">
                    <button onclick="closeAppointmentStatusModal()" 
                        style="padding: 10px 20px; border: 1px solid #e5e7eb; background: white; border-radius: 6px; cursor: pointer;">
                        Cancel
                    </button>
                    <button onclick="saveAppointmentStatus('${appointmentId}')" 
                        style="padding: 10px 20px; background: #6B46C1; color: white; border: none; border-radius: 6px; cursor: pointer;">
                        <i class="fas fa-save"></i> Save Status
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Set current status
    window.selectedAppointmentStatus = appointment.status || 'scheduled';
    updateFeeSection(window.selectedAppointmentStatus);
};

// Select appointment status
window.selectAppointmentStatus = function(status) {
    // Update button states
    Object.keys(APPOINTMENT_STATUSES).forEach(s => {
        const btn = document.getElementById(`status-btn-${s}`);
        if (btn) {
            const config = APPOINTMENT_STATUSES[s];
            if (s === status) {
                btn.style.border = `2px solid ${config.color}`;
                btn.style.background = `${config.color}20`;
                btn.querySelector('span').style.fontWeight = '600';
            } else {
                btn.style.border = '2px solid #e5e7eb';
                btn.style.background = 'white';
                btn.querySelector('span').style.fontWeight = '400';
            }
        }
    });
    
    window.selectedAppointmentStatus = status;
    updateFeeSection(status);
};

// Update fee section visibility
function updateFeeSection(status) {
    const feeSection = document.getElementById('fee-section');
    const statusConfig = APPOINTMENT_STATUSES[status];
    
    if (feeSection && statusConfig && statusConfig.fee) {
        feeSection.style.display = 'block';
        
        // Set default fee amount
        const feeConfig = APPOINTMENT_FEES[status];
        if (feeConfig) {
            document.getElementById('fee-amount').value = feeConfig.default_amount;
        }
    } else if (feeSection) {
        feeSection.style.display = 'none';
    }
}

// Save appointment status
window.saveAppointmentStatus = async function(appointmentId) {
    const status = window.selectedAppointmentStatus;
    const notes = document.getElementById('status-notes').value;
    const applyFee = document.getElementById('apply-fee')?.checked;
    const feeAmount = parseFloat(document.getElementById('fee-amount')?.value || 0);
    const feeNotes = document.getElementById('fee-notes')?.value;
    
    try {
        // Update appointment status
        const { error: updateError } = await supabase
            .from('appointments')
            .update({
                status: status,
                status_notes: notes,
                status_updated_at: new Date().toISOString(),
                status_updated_by: JSON.parse(localStorage.getItem('bewell_user') || '{}').username || 'unknown'
            })
            .eq('id', appointmentId);
        
        if (updateError) throw updateError;
        
        // If fee should be applied and status requires it
        if (applyFee && APPOINTMENT_STATUSES[status].fee && feeAmount > 0) {
            await applyAppointmentFee(appointmentId, status, feeAmount, feeNotes);
        }
        
        // Add to accounting based on status
        if (status === 'no_show' || status === 'late_cancel') {
            await addToAccountingQueue(appointmentId, status, feeAmount);
        } else if (status === 'completed' || status === 'seen') {
            // Create check-in record for completed appointments
            await createCompletedAppointmentCheckIn(appointmentId);
        }
        
        // Close modal
        closeAppointmentStatusModal();
        
        // Refresh calendar if it's open
        if (window.loadAppointments) {
            window.loadAppointments();
        }
        
        // Show success message
        if (window.showToast) {
            showToast('Appointment status updated successfully', 'success');
        } else {
            alert('Appointment status updated successfully');
        }
        
    } catch (error) {
        console.error('Error updating appointment status:', error);
        alert('Failed to update appointment status: ' + error.message);
    }
};

// Apply appointment fee
async function applyAppointmentFee(appointmentId, status, amount, notes) {
    const { data: appointment } = await supabase
        .from('appointments')
        .select('*')
        .eq('id', appointmentId)
        .single();
    
    if (!appointment) return;
    
    const feeConfig = APPOINTMENT_FEES[status];
    if (!feeConfig) return;
    
    // Create fee record
    const feeRecord = {
        appointment_id: appointmentId,
        patient_id: appointment.patient_id,
        fee_type: status,
        service_name: feeConfig.service_name,
        amount: amount,
        description: feeConfig.description,
        notes: notes,
        created_at: new Date().toISOString(),
        created_by: JSON.parse(localStorage.getItem('bewell_user') || '{}').username || 'unknown'
    };
    
    // Save to appointment_fees table
    await supabase
        .from('appointment_fees')
        .insert(feeRecord);
}

// Add to accounting queue for next export
async function addToAccountingQueue(appointmentId, status, feeAmount) {
    const { data: appointment } = await supabase
        .from('appointments')
        .select('*')
        .eq('id', appointmentId)
        .single();
    
    if (!appointment) return;
    
    // Get patient name and phone from appointment meta
    const patientName = appointment.meta?.patient_name || 'Unknown Patient';
    const patientPhone = appointment.meta?.patient_phone || appointment.meta?.phone || '';
    
    // Create eastern time date
    const eastDate = new Date().toLocaleString('en-US', { timeZone: 'America/New_York' });
    const eastDateObj = new Date(eastDate);
    const dateStr = `${eastDateObj.getFullYear()}-${String(eastDateObj.getMonth() + 1).padStart(2, '0')}-${String(eastDateObj.getDate()).padStart(2, '0')}`;
    
    // Create a check-in record for the fee
    const feeCheckIn = {
        id: `fee_${appointmentId}_${Date.now()}`,
        patient_name: patientName,
        phone: patientPhone,
        check_in_time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZone: 'America/New_York' }),
        is_new_patient: false,
        services: [APPOINTMENT_FEES[status].service_name],
        service_amounts: { [APPOINTMENT_FEES[status].service_name]: feeAmount },
        service_tips: { [APPOINTMENT_FEES[status].service_name]: 0 },
        status: 'completed',
        location: appointment.location || 'Birmingham',
        comment: `Auto-generated from ${status === 'no_show' ? 'no-show' : 'late cancellation'} - ${appointment.service_name} on ${new Date(appointment.start_time).toLocaleDateString()}`,
        appointment_id: appointmentId,
        auto_generated: true,
        date_in: dateStr,
        dateIn: dateStr,
        timeIn: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZone: 'America/New_York' }),
        timeOut: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZone: 'America/New_York' })
    };
    
    // Add to today's check-ins for accounting export - using the location-specific key
    const locationKey = `checkins_${appointment.location || 'Birmingham'}_${dateStr}`;
    const existingCheckins = JSON.parse(localStorage.getItem(locationKey) || '[]');
    existingCheckins.push(feeCheckIn);
    localStorage.setItem(locationKey, JSON.stringify(existingCheckins));
    
    // Also add to the allCheckins array for front desk display
    const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
    allCheckins.push(feeCheckIn);
    localStorage.setItem('allCheckins', JSON.stringify(allCheckins));
    
    console.log(`Added ${status} fee to accounting queue for ${patientName} at ${appointment.location}`);
}

// Create check-in for completed appointments
async function createCompletedAppointmentCheckIn(appointmentId) {
    const { data: appointment } = await supabase
        .from('appointments')
        .select('*')
        .eq('id', appointmentId)
        .single();
    
    if (!appointment) return;
    
    // Get patient name and phone from appointment meta
    const patientName = appointment.meta?.patient_name || 'Unknown Patient';
    const patientPhone = appointment.meta?.patient_phone || appointment.meta?.phone || '';
    
    // Create eastern time date
    const eastDate = new Date().toLocaleString('en-US', { timeZone: 'America/New_York' });
    const eastDateObj = new Date(eastDate);
    const dateStr = `${eastDateObj.getFullYear()}-${String(eastDateObj.getMonth() + 1).padStart(2, '0')}-${String(eastDateObj.getDate()).padStart(2, '0')}`;
    
    // Create a check-in record for the completed appointment
    const checkIn = {
        id: `apt_${appointmentId}_${Date.now()}`,
        patient_name: patientName,
        phone: patientPhone,
        check_in_time: new Date(appointment.start_time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZone: 'America/New_York' }),
        is_new_patient: appointment.meta?.is_new_patient || false,
        services: [appointment.service_name || appointment.service_key],
        service_amounts: {},  // Will be filled by accounting export
        service_tips: {},     // Will be filled by accounting export
        status: 'completed',
        location: appointment.location || 'Birmingham',
        comment: `From appointment - ${appointment.service_name}`,
        appointment_id: appointmentId,
        auto_generated: true,
        date_in: dateStr,
        dateIn: dateStr,
        timeIn: new Date(appointment.start_time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZone: 'America/New_York' }),
        timeOut: new Date(appointment.end_time || new Date(appointment.start_time).getTime() + (appointment.duration * 60000)).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', timeZone: 'America/New_York' }),
        duration: appointment.duration || 30
    };
    
    // Only add if there's not already a check-in for this appointment
    const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
    const existingCheckIn = allCheckins.find(c => c.appointment_id === appointmentId);
    
    if (!existingCheckIn) {
        // Add to location-specific check-ins
        const locationKey = `checkins_${appointment.location || 'Birmingham'}_${dateStr}`;
        const locationCheckins = JSON.parse(localStorage.getItem(locationKey) || '[]');
        locationCheckins.push(checkIn);
        localStorage.setItem(locationKey, JSON.stringify(locationCheckins));
        
        // Also add to allCheckins
        allCheckins.push(checkIn);
        localStorage.setItem('allCheckins', JSON.stringify(allCheckins));
        
        console.log(`Created check-in for completed appointment: ${patientName} - ${appointment.service_name}`);
    }
}

// Close modal
window.closeAppointmentStatusModal = function() {
    const modal = document.getElementById('appointment-status-modal');
    if (modal) {
        modal.remove();
    }
};

// Enhanced appointment click handler
window.handleAppointmentClick = function(appointmentId, event) {
    event.stopPropagation();
    showAppointmentStatusModal(appointmentId);
};

// Make time slots larger in calendar view
window.enhanceCalendarTimeSlots = function() {
    const style = document.createElement('style');
    style.textContent = `
        /* Make time slots taller */
        .time-slot {
            min-height: 60px !important;
            height: 60px !important;
        }
        
        /* Appointment blocks with better visibility */
        .appointment-block {
            font-size: 11px !important;
            padding: 4px 6px !important;
            cursor: pointer !important;
            position: relative !important;
            margin-bottom: 2px !important;
            overflow: visible !important;
            min-height: 25px !important;
            line-height: 1.2 !important;
            border-radius: 4px !important;
            box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1) !important;
        }
        
        /* Status indicator on appointments */
        .appointment-block::before {
            content: '';
            position: absolute;
            left: 0;
            top: 0;
            bottom: 0;
            width: 3px;
            background: var(--status-color, #6B46C1);
            border-radius: 4px 0 0 4px;
        }
        
        /* Allow multiple appointments per slot */
        .provider-column .time-slot {
            display: flex;
            flex-direction: column;
            gap: 2px;
            padding: 2px;
            align-items: stretch;
        }
        
        /* Status badges on appointments */
        .appointment-status-badge {
            position: absolute;
            top: 2px;
            right: 2px;
            width: 16px;
            height: 16px;
            border-radius: 50%;
            background: white;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 10px;
            box-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
        }
        
        /* Hover effect */
        .appointment-block:hover {
            transform: translateY(-1px);
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.15) !important;
            z-index: 10;
        }
    `;
    document.head.appendChild(style);
};

// Initialize when page loads
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', enhanceCalendarTimeSlots);
} else {
    enhanceCalendarTimeSlots();
}

console.log('Appointment Status Manager loaded!');