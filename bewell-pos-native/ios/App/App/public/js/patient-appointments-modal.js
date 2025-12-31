// Patient Appointments Modal Integration
console.log('Patient Appointments Modal loading...');

// Add appointments summary to patient modal
window.addAppointmentsSummaryToModal = function(patientId) {
    console.log('Adding appointments summary for patient:', patientId);
    
    // Find the visit history section by looking for "Visit History" heading
    const headings = document.querySelectorAll('.detail-group h3');
    let visitHistorySection = null;
    
    headings.forEach(h3 => {
        if (h3.textContent.includes('Visit History')) {
            visitHistorySection = h3.parentElement;
        }
    });
    
    if (!visitHistorySection) {
        console.log('Visit history section not found - using new tabbed interface, skipping appointments integration');
        return;
    }
    
    // Create appointments summary section
    const appointmentsSummary = document.createElement('div');
    appointmentsSummary.className = 'detail-group';
    appointmentsSummary.style.cssText = 'background: #f0f9ff; border: 1px solid #bae6fd; padding: 15px; border-radius: 8px; margin-top: 15px;';
    appointmentsSummary.innerHTML = `
        <h3 style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
            <span><i class="fas fa-calendar-check"></i> Appointments</span>
            <button class="btn btn-primary btn-small" onclick="openAppointmentsPanel('${patientId}')" style="font-size: 0.9rem;">
                <i class="fas fa-list"></i> View All Appointments
            </button>
        </h3>
        <div id="next-appointment-${patientId}" style="margin-bottom: 15px;">
            <!-- Next appointment will be inserted here -->
        </div>
        <div id="appointments-summary-${patientId}" style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;">
            <div style="text-align: center; padding: 10px; background: white; border-radius: 6px;">
                <div style="font-size: 1.5rem; font-weight: bold; color: #6B46C1;">--</div>
                <div style="font-size: 0.85rem; color: #657;">Past</div>
            </div>
            <div style="text-align: center; padding: 10px; background: white; border-radius: 6px;">
                <div style="font-size: 1.5rem; font-weight: bold; color: #10b981;">--</div>
                <div style="font-size: 0.85rem; color: #657;">Today</div>
            </div>
            <div style="text-align: center; padding: 10px; background: white; border-radius: 6px;">
                <div style="font-size: 1.5rem; font-weight: bold; color: #3b82f6;">--</div>
                <div style="font-size: 0.85rem; color: #657;">Future</div>
            </div>
        </div>
    `;
    
    // Insert after visit history
    visitHistorySection.parentNode.insertBefore(appointmentsSummary, visitHistorySection.nextSibling);
    
    // Load appointment counts
    loadAppointmentSummary(patientId);
};

// Load appointment summary counts
async function loadAppointmentSummary(patientId) {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);
        
        // Fetch all appointments for this patient
        const { data: appointments, error } = await supabase
            .from('appointments')
            .select('*')
            .eq('patient_id', patientId);
        
        if (error) throw error;
        
        // Filter out cancelled appointments
        const activeAppointments = (appointments || []).filter(apt => 
            apt.status !== 'cancelled' && apt.status !== 'canceled'
        );
        
        // Count appointments by time period and find next appointment
        let past = 0, today_count = 0, future = 0;
        let nextAppointment = null;
        const now = new Date();
        
        activeAppointments.forEach(apt => {
            const aptDate = new Date(apt.start_time);
            const aptDateOnly = new Date(apt.start_time);
            aptDateOnly.setHours(0, 0, 0, 0);
            
            if (aptDateOnly < today) {
                past++;
            } else if (aptDateOnly.getTime() === today.getTime()) {
                today_count++;
                // If appointment is today but in the future, it could be next
                if (aptDate > now && (!nextAppointment || aptDate < new Date(nextAppointment.start_time))) {
                    nextAppointment = apt;
                }
            } else {
                future++;
                // Check if this is the next future appointment
                if (!nextAppointment || aptDate < new Date(nextAppointment.start_time)) {
                    nextAppointment = apt;
                }
            }
        });
        
        // Display next appointment
        const nextAptDiv = document.getElementById(`next-appointment-${patientId}`);
        if (nextAptDiv && nextAppointment) {
            const startTime = new Date(nextAppointment.start_time);
            const endTime = new Date(nextAppointment.end_time);
            const isToday = startTime.toDateString() === today.toDateString();
            
            nextAptDiv.innerHTML = `
                <div style="background: white; border: 2px solid ${isToday ? '#10b981' : '#3b82f6'}; border-radius: 8px; padding: 12px;">
                    <div style="font-size: 0.85rem; color: #657; margin-bottom: 5px;">
                        <i class="fas fa-clock"></i> ${isToday ? 'Next Appointment Today' : 'Next Appointment'}
                    </div>
                    <div style="font-weight: 600; color: #1f2937; font-size: 1rem;">
                        ${startTime.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                        at ${startTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                    </div>
                    <div style="color: #6b7280; font-size: 0.9rem; margin-top: 4px;">
                        <i class="fas fa-user-md"></i> ${nextAppointment.provider || 'No provider'} • 
                        <i class="fas fa-heartbeat"></i> ${nextAppointment.service_name || nextAppointment.service_key || 'No service'}
                    </div>
                </div>
            `;
        } else if (nextAptDiv) {
            nextAptDiv.innerHTML = `
                <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px; text-align: center; color: #6b7280;">
                    <i class="fas fa-calendar-times"></i> No upcoming appointments scheduled
                </div>
            `;
        }
        
        // Calculate total balance from all appointments
        const totalBalance = (appointments || []).reduce((sum, apt) => {
            return sum + (parseFloat(apt.balance_due) || 0);
        }, 0);
        
        // Update the summary display
        const summaryDiv = document.getElementById(`appointments-summary-${patientId}`);
        if (summaryDiv) {
            // Check if we need 3 or 4 columns based on balance
            const gridColumns = totalBalance > 0 ? 'repeat(4, 1fr)' : 'repeat(3, 1fr)';
            summaryDiv.style.gridTemplateColumns = gridColumns;
            
            summaryDiv.innerHTML = `
                <div style="text-align: center; padding: 10px; background: white; border-radius: 6px;">
                    <div style="font-size: 1.5rem; font-weight: bold; color: #6B46C1;">${past}</div>
                    <div style="font-size: 0.85rem; color: #657;">Past</div>
                </div>
                <div style="text-align: center; padding: 10px; background: white; border-radius: 6px;">
                    <div style="font-size: 1.5rem; font-weight: bold; color: #10b981;">${today_count}</div>
                    <div style="font-size: 0.85rem; color: #657;">Today</div>
                </div>
                <div style="text-align: center; padding: 10px; background: white; border-radius: 6px;">
                    <div style="font-size: 1.5rem; font-weight: bold; color: #3b82f6;">${future}</div>
                    <div style="font-size: 0.85rem; color: #657;">Future</div>
                </div>
                ${totalBalance > 0 ? `
                    <div style="text-align: center; padding: 10px; background: #fee2e2; border-radius: 6px; border: 1px solid #fecaca;">
                        <div style="font-size: 1.2rem; font-weight: bold; color: #dc2626;">$${totalBalance.toFixed(2)}</div>
                        <div style="font-size: 0.85rem; color: #dc2626;">Balance Due</div>
                    </div>
                ` : ''}
            `;
        }
        
    } catch (error) {
        console.error('Error loading appointment summary:', error);
    }
}

// Prevent multiple panels
let isOpeningPanel = false;

// Open appointments sliding panel
window.openAppointmentsPanel = async function(patientId) {
    console.log('Opening appointments panel for patient:', patientId);
    
    // Prevent multiple calls
    if (isOpeningPanel) {
        console.log('Panel is already opening, ignoring duplicate call');
        return;
    }
    isOpeningPanel = true;
    
    // Check if panel already exists
    let panel = document.getElementById('appointments-sliding-panel');
    if (!panel) {
        // Create the sliding panel
        panel = document.createElement('div');
        panel.id = 'appointments-sliding-panel';
        panel.className = 'appointments-panel';
        panel.style.cssText = `
            position: fixed;
            right: -600px;
            top: 0;
            width: 600px;
            height: 100vh;
            background: white;
            box-shadow: -4px 0 20px rgba(0, 0, 0, 0.15);
            z-index: 10000;
            transition: right 0.3s ease-in-out;
            display: flex;
            flex-direction: column;
        `;
        
        panel.innerHTML = `
            <div style="padding: 20px; background: #6B46C1; color: white; display: flex; justify-content: space-between; align-items: center;">
                <h2 style="margin: 0; flex: 1;">Appointments</h2>
                <button onclick="closeAppointmentsPanel()" style="background: none; border: none; color: white; font-size: 24px; cursor: pointer;">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div id="appointments-panel-content" style="flex: 1; overflow-y: auto; padding: 20px;">
                <div style="text-align: center; padding: 40px;">
                    <i class="fas fa-spinner fa-spin" style="font-size: 2rem; color: #6B46C1;"></i>
                    <p style="margin-top: 10px; color: #657;">Loading appointments...</p>
                </div>
            </div>
        `;
        
        document.body.appendChild(panel);
    }
    
    // Slide in the panel
    setTimeout(() => {
        panel.style.right = '0';
    }, 10);
    
    // Load appointments
    await loadDetailedAppointments(patientId);
    
    // Reset flag
    isOpeningPanel = false;
};

// Close appointments panel
window.closeAppointmentsPanel = function() {
    const panel = document.getElementById('appointments-sliding-panel');
    if (panel) {
        panel.style.right = '-600px';
        setTimeout(() => {
            panel.remove();
        }, 300);
    }
    // Reset flag
    isOpeningPanel = false;
};

// Load detailed appointments
async function loadDetailedAppointments(patientId) {
    const content = document.getElementById('appointments-panel-content');
    
    try {
        // Fetch appointments
        const { data: appointments, error } = await supabase
            .from('appointments')
            .select('*')
            .eq('patient_id', patientId)
            .order('start_time', { ascending: false });
        
        if (error) throw error;
        
        // Get patient info
        const patient = window.allPatients?.find(p => p.id === patientId);
        const patientName = patient ? `${patient.first_name} ${patient.last_name}` : 'Patient';
        
        // Categorize appointments
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const categorized = {
            today: [],
            future: [],
            past: []
        };
        
        (appointments || []).forEach(apt => {
            const aptDate = new Date(apt.start_time);
            const aptDateOnly = new Date(aptDate);
            aptDateOnly.setHours(0, 0, 0, 0);
            
            if (aptDateOnly.getTime() === today.getTime()) {
                categorized.today.push(apt);
            } else if (aptDateOnly > today) {
                categorized.future.push(apt);
            } else {
                categorized.past.push(apt);
            }
        });
        
        // Sort future appointments ascending, past descending
        categorized.future.sort((a, b) => new Date(a.start_time) - new Date(b.start_time));
        categorized.past.sort((a, b) => new Date(b.start_time) - new Date(a.start_time));
        
        // Calculate total balance due
        const totalBalanceDue = (appointments || []).reduce((sum, apt) => {
            return sum + (parseFloat(apt.balance_due) || 0);
        }, 0);
        
        // Build the content
        let html = `
            <div style="margin-bottom: 20px;">
                <h3 style="margin: 0; color: #1f2937;">${patientName}</h3>
                <p style="margin: 5px 0 0 0; color: #657;">Total appointments: ${appointments.length}</p>
                ${totalBalanceDue > 0 ? `
                    <div style="margin-top: 10px; padding: 10px; background: #fee2e2; border: 1px solid #fecaca; border-radius: 6px;">
                        <span style="font-weight: 600; color: #dc2626;">
                            <i class="fas fa-exclamation-circle"></i> Total Balance Due: $${totalBalanceDue.toFixed(2)}
                        </span>
                    </div>
                ` : `
                    <div style="margin-top: 10px; padding: 10px; background: #d1fae5; border: 1px solid #a7f3d0; border-radius: 6px;">
                        <span style="font-weight: 600; color: #059669;">
                            <i class="fas fa-check-circle"></i> No Balance Due
                        </span>
                    </div>
                `}
            </div>
            
            <div style="display: flex; gap: 10px; margin-bottom: 20px;">
                <button class="btn btn-primary" onclick="createAppointmentForPatient('${patientId}')">
                    <i class="fas fa-plus"></i> Schedule New
                </button>
                <button class="btn btn-secondary" onclick="showAppointmentsCalendar('${patientId}')">
                    <i class="fas fa-calendar"></i> Calendar View
                </button>
            </div>
        `;
        
        // Today's appointments
        if (categorized.today.length > 0) {
            html += `
                <div style="margin-bottom: 30px;">
                    <h4 style="color: #10b981; margin-bottom: 10px;">
                        <i class="fas fa-calendar-day"></i> Today (${categorized.today.length})
                    </h4>
                    ${renderAppointmentsList(categorized.today, 'today')}
                </div>
            `;
        }
        
        // Future appointments
        if (categorized.future.length > 0) {
            html += `
                <div style="margin-bottom: 30px;">
                    <h4 style="color: #3b82f6; margin-bottom: 10px;">
                        <i class="fas fa-calendar-plus"></i> Future Appointments (${categorized.future.length})
                    </h4>
                    ${renderAppointmentsList(categorized.future, 'future')}
                </div>
            `;
        }
        
        // Past appointments
        if (categorized.past.length > 0) {
            html += `
                <div style="margin-bottom: 30px;">
                    <h4 style="color: #6b7280; margin-bottom: 10px;">
                        <i class="fas fa-history"></i> Past Appointments (${categorized.past.length})
                    </h4>
                    ${renderAppointmentsList(categorized.past, 'past')}
                </div>
            `;
        }
        
        // No appointments
        if (appointments.length === 0) {
            html += `
                <div style="text-align: center; padding: 40px; color: #657;">
                    <i class="fas fa-calendar-times" style="font-size: 3rem; margin-bottom: 10px;"></i>
                    <p>No appointments found for this patient.</p>
                </div>
            `;
        }
        
        content.innerHTML = html;
        
    } catch (error) {
        console.error('Error loading appointments:', error);
        content.innerHTML = `
            <div style="text-align: center; padding: 40px; color: #dc3545;">
                <i class="fas fa-exclamation-triangle" style="font-size: 2rem;"></i>
                <p style="margin-top: 10px;">Error loading appointments</p>
                <p style="font-size: 0.9rem;">${error.message}</p>
            </div>
        `;
    }
}

// Render appointments list
function renderAppointmentsList(appointments, category) {
    let html = '<div style="display: flex; flex-direction: column; gap: 10px;">';
    
    appointments.forEach(apt => {
        const startTime = new Date(apt.start_time);
        const endTime = new Date(apt.end_time);
        const statusColor = getAppointmentStatusColor(apt.status);
        
        html += `
            <div class="appointment-card" style="
                background: ${category === 'past' ? '#f9fafb' : 'white'};
                border: 1px solid #e5e7eb;
                border-radius: 8px;
                padding: 15px;
                ${category === 'past' ? 'opacity: 0.8;' : ''}
                transition: all 0.2s;
                cursor: pointer;
            " onmouseover="this.style.boxShadow='0 4px 12px rgba(0,0,0,0.1)'" onmouseout="this.style.boxShadow='none'" onclick="openPaymentEditor('${apt.id}', '${apt.patient_id}')">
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
                            
                            ${/* Show attendance status for past appointments */''}
                            ${category === 'past' ? `
                                <div style="margin-top: 8px; padding-top: 8px; border-top: 1px solid #e5e7eb;">
                                    <div style="font-weight: 600; color: #1f2937; margin-bottom: 4px;">
                                        <i class="fas fa-user-check"></i> Attendance Status:
                                    </div>
                                    <div style="padding-left: 20px;">
                                        ${apt.status === 'completed' || apt.status === 'seen' ? 
                                            '<span style="color: #059669;"><i class="fas fa-check-circle"></i> Patient showed up</span>' :
                                            apt.status === 'no_show' ? 
                                            '<span style="color: #dc2626;"><i class="fas fa-user-xmark"></i> No-show (Fee may apply)</span>' :
                                            apt.status === 'cancelled' || apt.status === 'canceled' ? 
                                            '<span style="color: #f97316;"><i class="fas fa-calendar-xmark"></i> Cancelled</span>' :
                                            apt.status === 'late_cancel' ? 
                                            '<span style="color: #dc2626;"><i class="fas fa-clock-rotate-left"></i> Late cancellation (Fee may apply)</span>' :
                                            '<span style="color: #6b7280;"><i class="fas fa-question-circle"></i> Status not recorded</span>'
                                        }
                                    </div>
                                </div>
                            ` : ''}
                            
                            ${/* Show payment information */''}
                            <div style="margin-top: 8px; padding-top: 8px; border-top: 1px solid #e5e7eb;">
                                <div style="font-weight: 600; color: #1f2937; margin-bottom: 4px;">
                                    <i class="fas fa-credit-card"></i> Payment Information:
                                </div>
                                <div style="padding-left: 20px;">
                                    ${apt.payment_method ? `
                                        <div>Method: ${formatPaymentMethod(apt.payment_method)}</div>
                                    ` : '<div style="color: #6b7280;">No payment method recorded</div>'}
                                    ${apt.payment_amount !== null && apt.payment_amount !== undefined ? `
                                        <div>Amount Paid: $${apt.payment_amount.toFixed(2)}</div>
                                    ` : '<div>Amount Paid: $0.00</div>'}
                                    ${apt.balance_due !== null && apt.balance_due !== undefined && apt.balance_due > 0 ? `
                                        <div style="color: #dc2626; font-weight: 600;">Balance Due: $${apt.balance_due.toFixed(2)}</div>
                                    ` : ''}
                                    <div>Status: ${apt.payment_status === 'paid' ? 
                                        '<span style="color: #059669;"><i class="fas fa-check-circle"></i> Paid in Full</span>' : 
                                        apt.payment_status === 'partial' ?
                                        '<span style="color: #f59e0b;"><i class="fas fa-exclamation-circle"></i> Partial Payment</span>' :
                                        apt.payment_status === 'pending_insurance' ?
                                        '<span style="color: #3b82f6;"><i class="fas fa-clock"></i> Pending Insurance</span>' :
                                        '<span style="color: #dc2626;"><i class="fas fa-times-circle"></i> Unpaid</span>'
                                    }</div>
                                    <div style="margin-top: 5px;">
                                        <button class="btn btn-small" style="background: #6B46C1; color: white; font-size: 0.75rem;" onclick="openPaymentEditor('${apt.id}', '${apt.patient_id}'); event.stopPropagation();">
                                            <i class="fas fa-edit"></i> Edit Payment
                                        </button>
                                    </div>
                                </div>
                            </div>
                            
                            ${apt.notes ? `<div style="margin-top: 5px;"><i class="fas fa-sticky-note"></i> ${apt.notes}</div>` : ''}
                        </div>
                    </div>
                    ${category !== 'past' ? `
                        <div style="display: flex; flex-direction: column; gap: 5px;">
                            <button class="btn btn-small" style="background: #6B46C1; color: white; font-size: 0.8rem;" onclick="editAppointmentFromPanel('${apt.id}')">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                            ${apt.status === 'scheduled' || apt.status === 'confirmed' ? `
                                <button class="btn btn-small" style="background: #3b82f6; color: white; font-size: 0.8rem;" onclick="updateAppointmentStatus('${apt.id}', '${apt.patient_id}')">
                                    <i class="fas fa-user-check"></i> Update Status
                                </button>
                            ` : ''}
                            <button class="btn btn-small" style="background: #dc3545; color: white; font-size: 0.8rem;" onclick="cancelAppointmentFromPanel('${apt.id}', '${apt.patient_id}')">
                                <i class="fas fa-times"></i> Cancel
                            </button>
                        </div>
                    ` : category === 'past' && apt.status === 'scheduled' ? `
                        <div>
                            <button class="btn btn-small" style="background: #3b82f6; color: white; font-size: 0.8rem;" onclick="updateAppointmentStatus('${apt.id}', '${apt.patient_id}')">
                                <i class="fas fa-user-check"></i> Record Status
                            </button>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    });
    
    html += '</div>';
    return html;
}

// Get appointment status color
function getAppointmentStatusColor(status) {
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

// Edit appointment from panel
window.editAppointmentFromPanel = function(appointmentId) {
    // Close the panel
    closeAppointmentsPanel();
    
    // Redirect to calendar with appointment ID for editing
    window.location.href = `/staff/patient-calendar.html?edit=${appointmentId}`;
};

// Cancel appointment from panel
window.cancelAppointmentFromPanel = async function(appointmentId, patientId) {
    if (!confirm('Are you sure you want to cancel this appointment?')) {
        return;
    }
    
    try {
        const { error } = await supabase
            .from('appointments')
            .update({ status: 'cancelled' })
            .eq('id', appointmentId);
        
        if (error) throw error;
        
        // Reload the appointments panel
        await loadDetailedAppointments(patientId);
        
        // Update the summary counts
        await loadAppointmentSummary(patientId);
        
        if (window.showToast) {
            showToast('Appointment cancelled successfully', 'success');
        }
        
    } catch (error) {
        console.error('Error cancelling appointment:', error);
        alert('Failed to cancel appointment: ' + error.message);
    }
};

// Override the viewPatient function to add appointments
const originalViewPatient = window.viewPatient;
window.viewPatient = function(patientId) {
    originalViewPatient(patientId);
    
    // Add appointments summary after modal is created
    setTimeout(() => {
        addAppointmentsSummaryToModal(patientId);
    }, 100);
};

// Create appointment for patient
window.createAppointmentForPatient = function(patientId) {
    console.log('createAppointmentForPatient called with patientId:', patientId);
    
    // Close the appointments panel if open
    closeAppointmentsPanel();
    
    // Open the appointment scheduler popup
    if (window.openAppointmentScheduler) {
        window.openAppointmentScheduler(patientId);
    } else {
        // Fallback to calendar redirect if scheduler not loaded
        window.location.href = `/staff/patient-calendar.html?patient_id=${patientId}`;
    }
};

// Format payment method for display
function formatPaymentMethod(method) {
    const methodMap = {
        'credit_card': 'Credit Card',
        'credit': 'Credit Card',
        'debit': 'Debit Card',
        'cash': 'Cash',
        'check': 'Check',
        'insurance': 'Insurance',
        'gift_card': 'Gift Card',
        'care_credit': 'Care Credit',
        'carecredit': 'Care Credit',
        'hsa': 'HSA',
        'fsa': 'FSA',
        'venmo': 'Venmo',
        'zelle': 'Zelle',
        'other': 'Other'
    };
    
    return methodMap[method?.toLowerCase()] || method || 'Not specified';
}

// Update appointment status
window.updateAppointmentStatus = function(appointmentId, patientId) {
    // Check if appointment status manager is loaded
    if (window.showAppointmentStatusModal) {
        // Close the appointments panel
        closeAppointmentsPanel();
        
        // Show status modal
        window.showAppointmentStatusModal(appointmentId);
    } else {
        // Fallback: simple status update
        const status = prompt('Update appointment status:\n\nEnter one of: completed, no_show, cancelled, late_cancel');
        if (!status) return;
        
        updateAppointmentStatusSimple(appointmentId, status, patientId);
    }
};

// Simple status update (fallback)
async function updateAppointmentStatusSimple(appointmentId, status, patientId) {
    try {
        const validStatuses = ['completed', 'seen', 'no_show', 'cancelled', 'late_cancel', 'rescheduled'];
        if (!validStatuses.includes(status)) {
            alert('Invalid status. Please use: completed, no_show, cancelled, or late_cancel');
            return;
        }
        
        const { error } = await supabase
            .from('appointments')
            .update({ 
                status: status,
                status_updated_at: new Date().toISOString()
            })
            .eq('id', appointmentId);
        
        if (error) throw error;
        
        // Reload the appointments
        await loadDetailedAppointments(patientId);
        
        if (window.showToast) {
            showToast('Appointment status updated', 'success');
        } else {
            alert('Appointment status updated successfully');
        }
        
    } catch (error) {
        console.error('Error updating appointment status:', error);
        alert('Failed to update appointment status: ' + error.message);
    }
}

// Show appointments in calendar view
window.showAppointmentsCalendar = function(patientId) {
    console.log('showAppointmentsCalendar called with patientId:', patientId);
    console.log('window.allPatients:', window.allPatients);
    
    // Try different ways to get patient info
    let patient = window.allPatients?.find(p => p.id === patientId);
    
    // If not found in allPatients, try currentPatient
    if (!patient && window.currentPatient && window.currentPatient.id === patientId) {
        patient = window.currentPatient;
    }
    
    // If still not found, just redirect to calendar without error
    if (!patient) {
        console.log('Patient not found in allPatients, redirecting to calendar anyway');
        // Close the panel
        closeAppointmentsPanel();
        // Redirect to calendar
        window.location.href = `/staff/patient-calendar.html`;
        return;
    }
    
    // Close the panel
    closeAppointmentsPanel();
    
    // Redirect to calendar with patient info
    const patientName = `${patient.first_name} ${patient.last_name}`;
    window.location.href = `/staff/patient-calendar.html?patient=${encodeURIComponent(patientName)}&patient_id=${patientId}`;
};

// Get next appointment summary for expanded row
window.getNextAppointmentSummary = async function(patientId) {
    try {
        // Fetch appointments for this patient
        const { data: appointments, error } = await supabase
            .from('appointments')
            .select('*')
            .eq('patient_id', patientId)
            .order('start_time', { ascending: true });
        
        if (error) throw error;
        
        // Filter out cancelled appointments and find next upcoming
        const now = new Date();
        const activeAppointments = (appointments || []).filter(apt => 
            apt.status !== 'cancelled' && apt.status !== 'canceled' && new Date(apt.start_time) > now
        );
        
        if (activeAppointments.length === 0) {
            return '<span style="color: #6b7280;">No upcoming appointments</span>';
        }
        
        // Get the next appointment
        const next = activeAppointments[0];
        const startTime = new Date(next.start_time);
        const isToday = startTime.toDateString() === new Date().toDateString();
        
        return `
            <span style="color: ${isToday ? '#10b981' : '#3b82f6'};">
                <i class="fas fa-calendar-check"></i> 
                ${startTime.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} at 
                ${startTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })} - 
                ${next.service_name || next.service_key || 'Service'}
            </span>
        `;
        
    } catch (error) {
        console.error('Error getting next appointment:', error);
        return '<span style="color: #6b7280;">--</span>';
    }
};

// Payment Editor Modal
window.openPaymentEditor = async function(appointmentId, patientId) {
    console.log('Opening payment editor for appointment:', appointmentId);
    
    // Initialize appointment data
    let appointment = null;
    let checkin = null;
    
    // For test appointments or if fetching fails, use defaults
    const isTestAppointment = appointmentId.includes('test');
    
    if (!isTestAppointment) {
        // Get appointment details with payment info
        try {
            const { data: appointmentData, error } = await supabase
                .from('appointments')
                .select('*')
                .eq('id', appointmentId)
                .single();
            
            if (error) {
                console.warn('Failed to fetch appointment:', error);
                // Continue with defaults instead of throwing
            } else {
                appointment = appointmentData;
            }
        } catch (fetchError) {
            console.warn('Error fetching appointment data:', fetchError);
            // Continue with defaults
        }
    }
    
    // If no appointment data or test appointment, use defaults
    if (!appointment) {
        const now = new Date();
        appointment = {
            id: appointmentId,
            patient_id: patientId,
            start_time: now.toISOString(),
            service_name: 'Service',
            service_key: 'service'
        };
    }
    
    // Get patient info
    const patient = window.allPatients?.find(p => p.id === patientId);
    const patientName = patient ? `${patient.first_name} ${patient.last_name}` : 'Patient';
    
    // Get payment info from appointment directly
    const totalCost = appointment?.total_service_cost || appointment?.balance_due || 0;
    const amountPaid = appointment?.payment_amount || 0;
    const balanceDue = appointment?.balance_due || totalCost - amountPaid;
    const paymentMethod = appointment?.payment_method || '';
    const paymentStatus = appointment?.payment_status || 'unpaid';
    
    try {
        
        // Create payment modal
        let modal = document.getElementById('payment-editor-modal');
        if (!modal) {
            modal = document.createElement('div');
            modal.id = 'payment-editor-modal';
            modal.style.cssText = `
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0,0,0,0.5);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 10001;
            `;
            document.body.appendChild(modal);
        }
        
        modal.innerHTML = `
            <div style="background: white; border-radius: 8px; width: 90%; max-width: 500px; max-height: 80vh; overflow-y: auto; box-shadow: 0 4px 20px rgba(0,0,0,0.15);">
                <div style="padding: 20px; background: #6B46C1; color: white; border-radius: 8px 8px 0 0;">
                    <h3 style="margin: 0; display: flex; justify-content: space-between; align-items: center;">
                        <span><i class="fas fa-credit-card"></i> Edit Payment</span>
                        <button onclick="closePaymentEditor()" style="background: none; border: none; color: white; font-size: 20px; cursor: pointer;">
                            <i class="fas fa-times"></i>
                        </button>
                    </h3>
                </div>
                
                <div style="padding: 20px;">
                    <div style="margin-bottom: 20px;">
                        <h4 style="margin: 0 0 5px 0; color: #1f2937;">Patient: ${patientName}</h4>
                        <p style="margin: 0; color: #6b7280;">
                            ${new Date(appointment.start_time).toLocaleDateString('en-US', { 
                                weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' 
                            })}
                        </p>
                        <p style="margin: 0; color: #6b7280;">
                            ${appointment.service_name || appointment.service_key || 'Service'}
                        </p>
                    </div>
                    
                    <form id="payment-form" onsubmit="savePayment(event, '${appointmentId}', '${patientId}')">
                        <div style="display: grid; gap: 15px;">
                            <div>
                                <label style="display: block; margin-bottom: 5px; color: #374151; font-weight: 500;">Service Cost</label>
                                <input type="number" id="editServiceCost" step="0.01" required
                                    value="${totalCost.toFixed(2)}"
                                    style="width: 100%; padding: 8px; border: 1px solid #d1d5db; border-radius: 4px;"
                                    onchange="updatePaymentBalance()">
                            </div>
                            
                            <div>
                                <label style="display: block; margin-bottom: 5px; color: #374151; font-weight: 500;">Payment Method</label>
                                <select id="paymentMethod" required
                                    style="width: 100%; padding: 8px; border: 1px solid #d1d5db; border-radius: 4px;">
                                    <option value="">Select payment method</option>
                                    <option value="cash" ${paymentMethod === 'cash' ? 'selected' : ''}>Cash</option>
                                    <option value="credit_card" ${paymentMethod === 'credit_card' ? 'selected' : ''}>Credit Card</option>
                                    <option value="debit_card" ${paymentMethod === 'debit_card' ? 'selected' : ''}>Debit Card</option>
                                    <option value="check" ${paymentMethod === 'check' ? 'selected' : ''}>Check</option>
                                    <option value="care_credit" ${paymentMethod === 'care_credit' ? 'selected' : ''}>Care Credit</option>
                                    <option value="hsa" ${paymentMethod === 'hsa' ? 'selected' : ''}>HSA</option>
                                    <option value="fsa" ${paymentMethod === 'fsa' ? 'selected' : ''}>FSA</option>
                                    <option value="gift_card" ${paymentMethod === 'gift_card' ? 'selected' : ''}>Gift Card</option>
                                    <option value="insurance" ${paymentMethod === 'insurance' ? 'selected' : ''}>Insurance</option>
                                    <option value="venmo" ${paymentMethod === 'venmo' ? 'selected' : ''}>Venmo</option>
                                    <option value="zelle" ${paymentMethod === 'zelle' ? 'selected' : ''}>Zelle</option>
                                </select>
                            </div>
                            
                            <div>
                                <label style="display: block; margin-bottom: 5px; color: #374151; font-weight: 500;">Amount Paid</label>
                                <input type="number" id="amountPaid" step="0.01" required
                                    value="${amountPaid.toFixed(2)}"
                                    style="width: 100%; padding: 8px; border: 1px solid #d1d5db; border-radius: 4px;"
                                    onchange="updatePaymentBalance()">
                            </div>
                            
                            <div>
                                <label style="display: block; margin-bottom: 5px; color: #374151; font-weight: 500;">Balance Due</label>
                                <div id="balanceDue" style="padding: 8px; background: #f3f4f6; border-radius: 4px; font-weight: 600; color: ${balanceDue > 0 ? '#dc2626' : '#059669'};">$${balanceDue.toFixed(2)}</div>
                            </div>
                            
                            <div>
                                <label style="display: block; margin-bottom: 5px; color: #374151; font-weight: 500;">Payment Status</label>
                                <select id="paymentStatus" required
                                    style="width: 100%; padding: 8px; border: 1px solid #d1d5db; border-radius: 4px;">
                                    <option value="unpaid" ${paymentStatus === 'unpaid' ? 'selected' : ''}>Unpaid</option>
                                    <option value="paid" ${paymentStatus === 'paid' ? 'selected' : ''}>Paid in Full</option>
                                    <option value="partial" ${paymentStatus === 'partial' ? 'selected' : ''}>Partial Payment</option>
                                    <option value="pending_insurance" ${paymentStatus === 'pending_insurance' ? 'selected' : ''}>Pending Insurance</option>
                                </select>
                            </div>
                            
                            <div>
                                <label style="display: block; margin-bottom: 5px; color: #374151; font-weight: 500;">Notes (optional)</label>
                                <textarea id="paymentNotes" rows="3"
                                    style="width: 100%; padding: 8px; border: 1px solid #d1d5db; border-radius: 4px;"
                                    placeholder="Add any payment notes here..."></textarea>
                            </div>
                        </div>
                        
                        <div style="margin-top: 20px; display: flex; gap: 10px; justify-content: flex-end;">
                            <button type="button" onclick="closePaymentEditor()" 
                                style="padding: 8px 16px; background: #e5e7eb; color: #374151; border: none; border-radius: 4px; cursor: pointer;">
                                Cancel
                            </button>
                            <button type="submit" 
                                style="padding: 8px 16px; background: #6B46C1; color: white; border: none; border-radius: 4px; cursor: pointer;">
                                <i class="fas fa-save"></i> Save Payment
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        `;
        
        // Store appointment ID for saving
        window.currentEditingAppointment = appointmentId;
        
    } catch (error) {
        console.error('Error opening payment editor:', error);
        alert('Failed to load payment information: ' + error.message);
    }
};

// Close payment editor
window.closePaymentEditor = function() {
    const modal = document.getElementById('payment-editor-modal');
    if (modal) {
        modal.remove();
    }
};

// Update payment balance calculation
window.updatePaymentBalance = function() {
    const serviceCost = parseFloat(document.getElementById('editServiceCost').value) || 0;
    const amountPaid = parseFloat(document.getElementById('amountPaid').value) || 0;
    const balanceDue = serviceCost - amountPaid;
    
    const balanceDiv = document.getElementById('balanceDue');
    balanceDiv.textContent = `$${balanceDue.toFixed(2)}`;
    balanceDiv.style.color = balanceDue > 0 ? '#dc2626' : '#059669';
    
    // Auto-update payment status based on amounts
    const statusSelect = document.getElementById('paymentStatus');
    if (balanceDue <= 0) {
        statusSelect.value = 'paid';
    } else if (amountPaid > 0) {
        statusSelect.value = 'partial';
    } else {
        statusSelect.value = 'unpaid';
    }
};

// Save payment
window.savePayment = async function(event, appointmentId, patientId) {
    event.preventDefault();
    
    try {
        const serviceCost = parseFloat(document.getElementById('editServiceCost').value) || 0;
        const amountPaid = parseFloat(document.getElementById('amountPaid').value) || 0;
        const paymentMethod = document.getElementById('paymentMethod').value;
        const paymentStatus = document.getElementById('paymentStatus').value;
        const notes = document.getElementById('paymentNotes').value;
        const balanceDue = serviceCost - amountPaid;
        
        // Since patient_check_ins is in the front desk system, 
        // we'll store payment info directly in the appointments table
        
        // Update appointment with payment info
        const { error: appointmentError } = await supabase
            .from('appointments')
            .update({
                payment_method: paymentMethod,
                payment_amount: amountPaid,
                payment_status: paymentStatus,
                balance_due: balanceDue
            })
            .eq('id', appointmentId);
        
        if (appointmentError) throw appointmentError;
        
        // Try to record payment transaction if the table exists
        if (amountPaid > 0) {
            try {
                const { error: transactionError } = await supabase
                    .from('payment_transactions')
                    .insert({
                        patient_id: patientId,
                        appointment_id: appointmentId,
                        amount: amountPaid,
                        payment_method: paymentMethod,
                        transaction_type: 'payment',
                        notes: notes,
                        created_by: localStorage.getItem('userEmail') || 'staff'
                    });
                
                if (transactionError) {
                    console.warn('Could not record payment transaction:', transactionError);
                }
            } catch (error) {
                console.warn('Payment transactions table may not exist:', error);
            }
        }
        
        // Close modal and reload appointments
        closePaymentEditor();
        await loadDetailedAppointments(patientId);
        
        // Show success message
        if (window.showToast) {
            showToast('Payment information updated successfully', 'success');
        } else {
            alert('Payment information updated successfully');
        }
        
    } catch (error) {
        console.error('Error saving payment:', error);
        alert('Failed to save payment: ' + error.message);
    }
};

console.log('Patient Appointments Modal loaded!');