// Week View Fix - This file patches the patient calendar to show proper week view
(function() {
    // Store original functions
    const originalRenderWeekView = window.renderWeekView;
    
    // Override renderWeekView
    window.renderWeekView = async function() {
        try {
            const container = document.getElementById('calendarContainer');
            const startOfWeek = getStartOfWeek(currentDate);
            
            // If no staff members, show a message
            if (!staffMembers || staffMembers.length === 0) {
                container.innerHTML = `
                    <div class="calendar-container" style="padding: 2rem; text-align: center;">
                        <h3 style="color: #666; margin-bottom: 1rem;">No Staff Members Found</h3>
                        <p style="color: #888; margin-bottom: 2rem;">Please add staff members using the Settings button above.</p>
                        <button class="btn btn-primary" onclick="openSettings()">
                            <i class="fas fa-user-plus"></i> Add Staff Members
                        </button>
                    </div>
                `;
                return;
            }
            
            // Generate time slots
            const timeSlots = await generateTimeSlots();
            
            // Build calendar HTML
            let html = '<div class="calendar-container" style="overflow-x: auto; width: 100%;">';
            
            // Create wrapper
            html += '<div style="min-width: 900px;">';
            
            // Day headers
            html += '<div style="display: grid; grid-template-columns: 80px repeat(7, 1fr); background: #f8f8f8; border-bottom: 2px solid #e0e0e0;">';
            html += '<div style="border-right: 1px solid #e0e0e0;"></div>';
            
            // Add headers for each day of the week
            const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
            for (let d = 0; d < 7; d++) {
                const dayDate = new Date(startOfWeek);
                dayDate.setDate(dayDate.getDate() + d);
                const isToday = dayDate.toDateString() === new Date().toDateString();
                
                html += `<div style="text-align: center; padding: 12px 8px; border-right: 1px solid #e0e0e0; ${isToday ? 'background: #e6f2ff;' : ''}">
                    <div style="font-weight: 600;">${dayNames[d]}</div>
                    <div style="font-size: 0.875rem; color: #666;">${dayDate.getMonth() + 1}/${dayDate.getDate()}</div>
                </div>`;
            }
            html += '</div>';
            
            // Calendar grid
            html += '<div style="display: grid; grid-template-columns: 80px repeat(7, 1fr); max-height: 600px; overflow-y: auto;">';
            
            // Time column
            html += '<div style="background: #f8f8f8; border-right: 1px solid #e0e0e0;">';
            timeSlots.forEach((time, index) => {
                const isHour = time.endsWith(':00');
                html += `<div style="height: 40px; padding-right: 8px; display: flex; align-items: center; justify-content: flex-end; font-size: 0.75rem; color: #666; border-bottom: 1px solid ${isHour ? '#e0e0e0' : '#f0f0f0'};">${time}</div>`;
            });
            html += '</div>';
            
            // Create columns for each day
            for (let d = 0; d < 7; d++) {
                const dayDate = new Date(startOfWeek);
                dayDate.setDate(dayDate.getDate() + d);
                const dateStr = dayDate.toISOString().split('T')[0];
                const isToday = dayDate.toDateString() === new Date().toDateString();
                
                html += `<div class="day-column" data-date="${dateStr}" style="position: relative; border-right: 1px solid #e0e0e0; ${isToday ? 'background: #fafbff;' : 'background: white;'}">`;
                
                // Add time slots
                timeSlots.forEach((time, index) => {
                    const isHour = time.endsWith(':00');
                    const slotTime = convertTimeToMinutes(time);
                    html += `<div class="time-slot-row ${isHour ? 'hour' : ''}" 
                              data-time="${time}" 
                              data-minutes="${slotTime}"
                              data-date="${dateStr}"
                              onclick="handleWeekSlotClick(event, '${dateStr}', '${time}')"
                              style="height: 40px; border-bottom: 1px solid ${isHour ? '#e0e0e0' : '#f0f0f0'}; cursor: pointer; position: relative;"
                              onmouseover="this.style.background='rgba(107,70,193,0.05)'"
                              onmouseout="this.style.background='transparent'">
                    </div>`;
                });
                
                html += '</div>';
            }
            
            html += '</div>'; // End grid
            html += '</div>'; // End wrapper
            html += '</div>'; // End container
            
            container.innerHTML = html;
            
            // Position appointments
            setTimeout(async () => {
                console.log('Positioning week view appointments:', appointments.length);
                await positionWeekAppointments();
            }, 100);
            
        } catch (error) {
            console.error('Error in week view:', error);
        }
    };
    
    // Add week slot click handler
    window.handleWeekSlotClick = function(event, dateStr, time) {
        if (event.target.classList.contains('appointment-slot')) return;
        
        // Open appointment modal
        document.getElementById('modalTitle').textContent = 'New Appointment';
        document.getElementById('appointmentForm').reset();
        
        // Load services
        if (typeof loadServicesForModal === 'function') {
            loadServicesForModal();
        }
        
        // Pre-fill date and time
        document.getElementById('appointmentDate').value = dateStr;
        document.getElementById('startTime').value = time;
        
        // Populate providers
        document.getElementById('providerSelect').innerHTML = `
            <option value="">Select Provider</option>
            ${staffMembers.map(s => 
                `<option value="${s.id}">${s.name}</option>`
            ).join('')}
        `;
        
        document.getElementById('appointmentModal').classList.add('show');
    };
    
    // Position appointments for week view
    window.positionWeekAppointments = async function() {
        try {
            // Define default service colors - no database query needed
            const defaultColors = [
                '#6B46C1', '#3B82F6', '#10B981', '#F59E0B', '#EF4444', 
                '#8B5CF6', '#EC4899', '#14B8A6', '#F97316', '#06B6D4'
            ];
            
            const serviceColors = {};
            
            // Make sure we're not calling any problematic queries
            if (window.__originalPositionWeekAppointments) {
                // Skip the original function to avoid the services query
                console.log('Skipping original positionWeekAppointments to avoid services query');
            }
        
        const dayColumns = document.querySelectorAll('.day-column');
        console.log('Found day columns:', dayColumns.length);
        
        appointments.forEach(apt => {
            try {
                const aptDate = new Date(apt.start_time);
                const dateStr = aptDate.toISOString().split('T')[0];
                
                const dayColumn = document.querySelector(`.day-column[data-date="${dateStr}"]`);
                if (!dayColumn) {
                    console.log('No column for date:', dateStr);
                    return;
                }
                
                const startMinutes = aptDate.getHours() * 60 + aptDate.getMinutes();
                const endTime = new Date(apt.end_time);
                const endMinutes = endTime.getHours() * 60 + endTime.getMinutes();
                const duration = endMinutes - startMinutes;
                
                const startSlot = dayColumn.querySelector(`[data-minutes="${startMinutes}"]`);
                if (!startSlot) {
                    console.log('No slot for time:', startMinutes);
                    return;
                }
                
                const slotIndex = Array.from(dayColumn.querySelectorAll('.time-slot-row')).indexOf(startSlot);
                const top = slotIndex * 40;
                const height = Math.max((duration / 30) * 40 - 4, 20);
                
                // Use service_key or service_name to determine color
                const serviceKey = apt.service_key || apt.service_name || 'default';
                if (!serviceColors[serviceKey]) {
                    // Assign a color from the default palette
                    const colorIndex = Object.keys(serviceColors).length % defaultColors.length;
                    serviceColors[serviceKey] = defaultColors[colorIndex];
                }
                const serviceColor = serviceColors[serviceKey] || '#6B46C1';
                
                // Get patient name from joined data or meta
                let patientName = 'Unknown';
                if (apt.master_patients) {
                    patientName = `${apt.master_patients.first_name || ''} ${apt.master_patients.last_name || ''}`.trim();
                } else if (apt.meta?.patient_name) {
                    patientName = apt.meta.patient_name;
                } else if (apt.patient_name) {
                    patientName = apt.patient_name;
                }
                
                const providerName = apt.provider || '';
                
                const appointmentEl = document.createElement('div');
                appointmentEl.className = 'appointment-slot';
                appointmentEl.style.cssText = `
                    position: absolute;
                    top: ${top}px;
                    left: 4px;
                    right: 4px;
                    height: ${height}px;
                    background-color: ${serviceColor};
                    color: white;
                    border-radius: 4px;
                    padding: 4px 6px;
                    font-size: 0.75rem;
                    cursor: pointer;
                    overflow: hidden;
                    z-index: 10;
                    box-shadow: 0 1px 3px rgba(0,0,0,0.2);
                `;
                appointmentEl.innerHTML = `
                    <div style="font-weight: 600; overflow: hidden; text-overflow: ellipsis;">${patientName}</div>
                    <div style="font-size: 0.65rem; opacity: 0.9;">${apt.service_name || ''}</div>
                    ${providerName ? `<div style="font-size: 0.6rem; opacity: 0.8;">${providerName}</div>` : ''}
                `;
                appointmentEl.onclick = () => editAppointment(apt.id);
                
                dayColumn.appendChild(appointmentEl);
                
            } catch (error) {
                console.error('Error positioning appointment:', error);
            }
        });
        
        } catch (error) {
            console.error('Error in positionWeekAppointments:', error);
            // Continue even if there's an error
        }
    };
    
    console.log('Week view fix loaded!');
})();