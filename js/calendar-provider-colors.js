// Calendar Provider Colors Enhancement
// This script updates the calendar to use provider colors instead of service colors

(function() {
    'use strict';
    
    console.log('Calendar Provider Colors Enhancement loaded');
    
    // Store original positionAppointments functions if they exist
    const originalPositionAppointments = window.positionAppointments;
    const originalPositionDayAppointments = window.positionDayAppointments;
    
    // Override positionAppointments to use provider colors
    window.positionAppointments = async function() {
        console.log('Enhanced positionAppointments called');
        
        // Get staff members with their colors
        const staffColorMap = {};
        if (window.staffMembers && Array.isArray(window.staffMembers)) {
            window.staffMembers.forEach(staff => {
                staffColorMap[staff.id] = staff.calendar_color || staff.color || '#6B46C1';
            });
            console.log('Staff color map:', staffColorMap);
        }
        
        // Apply filters to appointments
        const filteredAppointments = window.filterAppointments ? window.filterAppointments(window.appointments) : window.appointments;
        
        console.log('Positioning appointments with provider colors:', filteredAppointments.length);
        
        filteredAppointments.forEach(apt => {
            // Find provider ID
            const providerId = apt.provider_id || apt.meta?.provider_id || apt.meta?.staff_id;
            
            // Determine color based on appointment status
            let appointmentColor;
            if (apt.status === 'pending_approval' || apt.status === 'pending') {
                // Light/faded color for pending appointments
                appointmentColor = '#d1d5db'; // Light gray
            } else if (apt.status === 'confirmed' || apt.status === 'scheduled') {
                // Use therapist color for confirmed appointments
                appointmentColor = staffColorMap[providerId] || '#6B46C1'; // Default purple
            } else {
                // Other statuses use default
                appointmentColor = '#9ca3af'; // Medium gray
            }
            
            // Find staff column
            let staffColumn = document.querySelector(`.staff-column[data-staff-id="${providerId}"]`);
            
            // If no matching staff column found, try to find staff by name
            if (!staffColumn && apt.provider) {
                const matchingStaff = window.staffMembers.find(s => s.name === apt.provider);
                if (matchingStaff) {
                    staffColumn = document.querySelector(`.staff-column[data-staff-id="${matchingStaff.id}"]`);
                }
            }
            
            // If still no match, use first available staff column as fallback
            if (!staffColumn) {
                staffColumn = document.querySelector('.staff-column');
            }
            
            if (!staffColumn) return;
            
            const startTime = new Date(apt.start_time);
            const endTime = new Date(apt.end_time);
            
            const startMinutes = startTime.getHours() * 60 + startTime.getMinutes();
            const endMinutes = endTime.getHours() * 60 + endTime.getMinutes();
            const duration = endMinutes - startMinutes;
            
            // Find the starting slot
            const startSlot = staffColumn.querySelector(`[data-minutes="${startMinutes}"]`);
            if (!startSlot) return;
            
            // Find all appointments in this time slot
            const existingAppointments = startSlot.querySelectorAll('.appointment-slot').length;
            
            // Note: appointmentColor is already determined above based on status
            // For confirmed appointments, appointmentColor contains the therapist color
            // For pending appointments, appointmentColor contains the light gray
            
            // Get patient name
            let patientName = 'Unknown Patient';
            if (apt.master_patients) {
                patientName = `${apt.master_patients.first_name || ''} ${apt.master_patients.last_name || ''}`.trim();
            } else if (apt.meta?.patient_name) {
                patientName = apt.meta.patient_name;
            } else if (apt.patient_name) {
                patientName = apt.patient_name;
            }
            
            const appointmentEl = document.createElement('div');
            appointmentEl.className = 'appointment-slot draggable';
            appointmentEl.style.backgroundColor = appointmentColor; // Use status-based color
            appointmentEl.draggable = true;
            appointmentEl.dataset.appointmentId = apt.id;
            appointmentEl.dataset.duration = duration.toString();
            appointmentEl.setAttribute('data-status', apt.status || 'scheduled');
            
            // Add visual indicators for pending appointments
            if (apt.status === 'pending_approval' || apt.status === 'pending') {
                appointmentEl.style.opacity = '0.7';
                appointmentEl.style.border = '2px dashed #6b7280';
                appointmentEl.title = 'Pending Approval - Patient not yet charged';
            } else if (apt.status === 'confirmed' || apt.status === 'scheduled') {
                appointmentEl.style.opacity = '1';
                appointmentEl.style.border = 'none';
                appointmentEl.title = 'Confirmed - Patient charged';
            }
            
            // Add status indicator if not scheduled
            const statusIcon = apt.status && apt.status !== 'scheduled' && window.APPOINTMENT_STATUSES?.[apt.status] ? 
                `<div class="appointment-status-icon" style="background: ${window.APPOINTMENT_STATUSES[apt.status].color};"><i class="fas ${window.APPOINTMENT_STATUSES[apt.status].icon}" style="font-size: 10px; color: white;"></i></div>` : '';
            
            // Get provider name
            let providerName = '';
            if (apt.provider_name) {
                providerName = apt.provider_name;
            } else if (providerId) {
                const provider = window.staffMembers.find(s => s.id === providerId);
                if (provider) {
                    providerName = provider.name;
                }
            }
            
            appointmentEl.innerHTML = `
                <div class="appointment-patient">${patientName}</div>
                <div class="appointment-service">${apt.service_name || 'Service'}</div>
                ${providerName ? `<div class="appointment-provider" style="font-size: 0.65rem; opacity: 0.8;"><i class="fas fa-user-md"></i> ${providerName}</div>` : ''}
                ${statusIcon}
            `;
            
            // Click handler
            appointmentEl.onclick = (e) => {
                e.stopPropagation();
                if (window.showAppointmentStatusModal) {
                    window.showAppointmentStatusModal(apt.id, apt.status);
                } else if (window.editAppointment) {
                    window.editAppointment(apt.id);
                }
            };
            
            // Right-click context menu
            appointmentEl.oncontextmenu = (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (confirm(`Delete appointment for ${patientName}?`)) {
                    if (window.deleteAppointment) {
                        window.deleteAppointment(apt.id);
                    }
                }
            };
            
            // Add drag events
            appointmentEl.ondragstart = window.handleDragStart;
            appointmentEl.ondragend = window.handleDragEnd;
            
            // Append to the time slot (max 2 per slot)
            if (existingAppointments < 2) {
                startSlot.appendChild(appointmentEl);
            }
        });
    };
    
    // Override positionDayAppointments to use provider colors
    window.positionDayAppointments = async function() {
        console.log('Enhanced positionDayAppointments called');
        
        // Get staff members with their colors
        const staffColorMap = {};
        if (window.staffMembers && Array.isArray(window.staffMembers)) {
            window.staffMembers.forEach(staff => {
                staffColorMap[staff.id] = staff.calendar_color || staff.color || '#6B46C1';
            });
        }
        
        const dayAppointments = window.appointments.filter(apt => {
            const aptDate = new Date(apt.start_time);
            return aptDate.toDateString() === window.currentDate.toDateString();
        });
        
        console.log('Day appointments with provider colors:', dayAppointments.length);
        
        dayAppointments.forEach(apt => {
            const providerId = apt.provider_id || apt.meta?.provider_id || apt.meta?.staff_id || '1';
            const staffColumn = document.querySelector(`[data-staff-id="${providerId}"]`);
            if (!staffColumn) return;
            
            const startTime = new Date(apt.start_time);
            const endTime = new Date(apt.end_time);
            
            const startMinutes = startTime.getHours() * 60 + startTime.getMinutes();
            const endMinutes = endTime.getHours() * 60 + endTime.getMinutes();
            const duration = endMinutes - startMinutes;
            
            // Find the starting slot
            const startSlot = staffColumn.querySelector(`[data-minutes="${startMinutes}"]`);
            if (!startSlot) return;
            
            // Find all appointments in this time slot
            const existingAppointments = startSlot.querySelectorAll('.appointment-slot').length;
            
            // Determine color based on appointment status
            let appointmentColor;
            if (apt.status === 'pending_approval' || apt.status === 'pending') {
                // Light/faded color for pending appointments
                appointmentColor = '#d1d5db'; // Light gray
            } else if (apt.status === 'confirmed' || apt.status === 'scheduled') {
                // Use therapist color for confirmed appointments
                appointmentColor = staffColorMap[providerId] || '#6B46C1'; // Default purple
            } else {
                // Other statuses use default
                appointmentColor = '#9ca3af'; // Medium gray
            }
            
            // Get patient name
            let patientName = 'Unknown Patient';
            if (apt.master_patients) {
                patientName = `${apt.master_patients.first_name || ''} ${apt.master_patients.last_name || ''}`.trim();
            } else if (apt.meta?.patient_name) {
                patientName = apt.meta.patient_name;
            } else if (apt.patient_name) {
                patientName = apt.patient_name;
            }
            
            const appointmentEl = document.createElement('div');
            appointmentEl.className = 'appointment-slot draggable';
            appointmentEl.style.backgroundColor = appointmentColor; // Use status-based color
            appointmentEl.draggable = true;
            appointmentEl.dataset.appointmentId = apt.id;
            appointmentEl.dataset.duration = duration.toString();
            appointmentEl.setAttribute('data-status', apt.status || 'scheduled');
            
            // Add visual indicators for pending appointments
            if (apt.status === 'pending_approval' || apt.status === 'pending') {
                appointmentEl.style.opacity = '0.7';
                appointmentEl.style.border = '2px dashed #6b7280';
                appointmentEl.title = 'Pending Approval - Patient not yet charged';
            } else if (apt.status === 'confirmed' || apt.status === 'scheduled') {
                appointmentEl.style.opacity = '1';
                appointmentEl.style.border = 'none';
                appointmentEl.title = 'Confirmed - Patient charged';
            }
            
            // Add status indicator if not scheduled
            const statusIcon = apt.status && apt.status !== 'scheduled' && window.APPOINTMENT_STATUSES?.[apt.status] ? 
                `<div class="appointment-status-icon" style="background: ${window.APPOINTMENT_STATUSES[apt.status].color};"><i class="fas ${window.APPOINTMENT_STATUSES[apt.status].icon}" style="font-size: 10px; color: white;"></i></div>` : '';
            
            // Get provider name
            let providerName = '';
            if (apt.provider_name) {
                providerName = apt.provider_name;
            } else if (providerId) {
                const provider = window.staffMembers.find(s => s.id === providerId);
                if (provider) {
                    providerName = provider.name;
                }
            }
            
            appointmentEl.innerHTML = `
                <div class="appointment-patient">${patientName}</div>
                <div class="appointment-service">${apt.service_name || 'Service'}</div>
                ${providerName ? `<div class="appointment-provider" style="font-size: 0.65rem; opacity: 0.8;"><i class="fas fa-user-md"></i> ${providerName}</div>` : ''}
                ${statusIcon}
            `;
            
            // Click handler
            appointmentEl.onclick = (e) => {
                e.stopPropagation();
                if (window.showAppointmentStatusModal) {
                    window.showAppointmentStatusModal(apt.id, apt.status);
                } else if (window.editAppointment) {
                    window.editAppointment(apt.id);
                }
            };
            
            // Right-click context menu
            appointmentEl.oncontextmenu = (e) => {
                e.preventDefault();
                e.stopPropagation();
                if (confirm(`Delete appointment for ${patientName}?`)) {
                    if (window.deleteAppointment) {
                        window.deleteAppointment(apt.id);
                    }
                }
            };
            
            // Add drag events
            appointmentEl.ondragstart = window.handleDragStart;
            appointmentEl.ondragend = window.handleDragEnd;
            
            // Append to the time slot (max 2 per slot)
            if (existingAppointments < 2) {
                startSlot.appendChild(appointmentEl);
            }
        });
    };
    
    // Also update the loadStaff function to ensure calendar_color is included
    const originalLoadStaff = window.loadStaff;
    window.loadStaff = async function() {
        console.log('Enhanced loadStaff called');
        
        try {
            // Get location filter
            const locationFilter = localStorage.getItem('calendar_location_filter') || '';
            console.log('Loading staff with location filter:', locationFilter || 'All Locations');
            
            // Build query - now include calendar_color
            let query = window.supabase
                .from('staff_members')
                .select('*')
                .eq('is_active', true);
            
            // Filter by location if selected
            if (locationFilter) {
                query = query.eq('location', locationFilter);
            }
            
            // Execute query
            const { data, error } = await query.order('first_name');
            
            if (error) {
                console.error('Error loading staff:', error);
                if (window.mockStaff) {
                    window.staffMembers = window.mockStaff;
                }
            } else if (data && data.length > 0) {
                console.log('Loaded staff members with colors:', data);
                
                window.staffMembers = data.map(staff => ({
                    id: staff.id,
                    name: `${staff.first_name} ${staff.last_name}`,
                    first_name: staff.first_name,
                    last_name: staff.last_name,
                    role: staff.role,
                    color: staff.calendar_color || staff.color || '#6B46C1', // Use calendar_color
                    calendar_color: staff.calendar_color, // Include it explicitly
                    location: staff.location,
                    is_active: staff.is_active
                }));
                
                // Log staff colors for debugging
                console.log('Staff colors:', window.staffMembers.map(s => ({
                    name: s.name,
                    color: s.calendar_color || s.color
                })));
            } else {
                // No staff found, use mock data
                if (window.mockStaff) {
                    window.staffMembers = window.mockStaff;
                }
            }
            
            document.documentElement.style.setProperty('--staff-count', window.staffMembers.length);
        } catch (error) {
            console.error('Error in loadStaff:', error);
            if (window.mockStaff) {
                window.staffMembers = window.mockStaff;
                document.documentElement.style.setProperty('--staff-count', window.staffMembers.length);
            }
        }
    };
    
    console.log('Provider color functions installed');
})();