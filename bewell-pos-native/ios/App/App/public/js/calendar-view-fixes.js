// Calendar View Fixes - Day view scrolling and Week view appointments
(function() {
    console.log('Calendar view fixes loading...');
    
    // Override renderDayView to add proper scrolling
    const originalRenderDayView = window.renderDayView;
    window.renderDayView = async function() {
        const container = document.getElementById('calendarContainer');
        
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
        
        // Format current date
        const dateStr = currentDate.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
        
        // Build calendar HTML with proper scrolling container
        let html = '<div class="calendar-container" style="height: calc(100vh - 200px); display: flex; flex-direction: column;">';
        
        // Date header
        html += `<div style="padding: 1rem; background: #f9f9f9; border-bottom: 2px solid #e0e0e0; text-align: center; flex-shrink: 0;">
                    <h3 style="margin: 0; color: #333;">${dateStr}</h3>
                 </div>`;
        
        // Scrollable content wrapper
        html += '<div style="flex: 1; overflow: auto; position: relative;">';
        
        // Staff headers
        html += '<div class="day-headers" style="position: sticky; top: 0; z-index: 20; background: #f9f9f9;">';
        html += '<div class="day-header time-header"></div>';
        
        staffMembers.forEach(staff => {
            html += `<div class="day-header">
                <div class="staff-name">${staff.name}</div>
                <div class="staff-role">${staff.role}</div>
            </div>`;
        });
        html += '</div>';
        
        // Calendar grid
        html += '<div class="calendar-grid">';
        
        // Time column
        html += '<div class="time-column">';
        timeSlots.forEach((time, index) => {
            const isHour = time.endsWith(':00');
            html += `<div class="time-slot ${isHour ? 'hour' : ''}">${time}</div>`;
        });
        html += '</div>';
        
        // Staff columns for single day
        staffMembers.forEach(staff => {
            html += `<div class="staff-column" data-staff-id="${staff.id}">`;
            
            // Add time slot rows
            timeSlots.forEach((time, index) => {
                const isHour = time.endsWith(':00');
                const slotTime = convertTimeToMinutes(time);
                html += `<div class="time-slot-row ${isHour ? 'hour' : ''}" 
                          data-time="${time}" 
                          data-minutes="${slotTime}"
                          data-staff-id="${staff.id}"
                          onclick="handleSlotClick(event, '${staff.id}', '${time}')"
                          ondrop="handleDrop(event)"
                          ondragover="handleDragOver(event)"
                          ondragleave="handleDragLeave(event)">
                    <button class="add-appointment-btn">+</button>
                </div>`;
            });
            
            html += '</div>';
        });
        
        html += '</div>'; // End calendar-grid
        html += '</div>'; // End scrollable wrapper
        html += '</div>'; // End calendar-container
        
        container.innerHTML = html;
        
        // Update the CSS variable for staff count
        document.documentElement.style.setProperty('--staff-count', staffMembers.length);
        
        // Position appointments after DOM is ready
        setTimeout(() => positionDayAppointments(), 100);
    };
    
    // Fix for week view appointments not showing
    // Override the date range calculation to be more inclusive
    const originalLoadAppointments = window.loadAppointments;
    window.loadAppointments = async function() {
        try {
            let startDate, endDate;
            
            if (currentView === 'week') {
                startDate = getStartOfWeek(currentDate);
                // Make sure we set time to start of day
                startDate.setHours(0, 0, 0, 0);
                
                endDate = new Date(startDate);
                endDate.setDate(endDate.getDate() + 7);
                // Make sure we set time to end of day
                endDate.setHours(23, 59, 59, 999);
            } else if (currentView === 'day') {
                startDate = new Date(currentDate);
                startDate.setHours(0, 0, 0, 0);
                endDate = new Date(currentDate);
                endDate.setHours(23, 59, 59, 999);
            } else if (currentView === 'month') {
                startDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
                endDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
                endDate.setHours(23, 59, 59, 999);
            }
            
            console.log('Loading appointments for date range:', {
                startDate: startDate.toISOString(),
                endDate: endDate.toISOString(),
                view: currentView
            });
            
            // Load appointments for the date range
            const { data, error } = await supabase
                .from('appointments')
                .select('*')
                .gte('start_time', startDate.toISOString())
                .lt('start_time', endDate.toISOString()) // Changed from lte to lt
                .order('start_time');
            
            // If we have appointments, load patient data separately
            if (data && data.length > 0) {
                const patientIds = [...new Set(data.map(apt => apt.patient_id).filter(id => id))];
                if (patientIds.length > 0) {
                    const { data: patients } = await supabase
                        .from('master_patients')
                        .select('id, first_name, last_name, email, phone')
                        .in('id', patientIds);
                    
                    // Map patient data to appointments
                    if (patients) {
                        const patientMap = {};
                        patients.forEach(p => patientMap[p.id] = p);
                        data.forEach(apt => {
                            if (apt.patient_id && patientMap[apt.patient_id]) {
                                apt.master_patients = patientMap[apt.patient_id];
                            }
                        });
                    }
                }
            }
            
            if (error) {
                console.error('Error loading appointments:', error);
            } else {
                console.log('Raw appointments from database:', data);
                // Filter out any cancelled appointments
                appointments = (data || []).filter(apt => 
                    apt.status !== 'cancelled' && 
                    apt.status !== 'canceled' // Handle both spellings
                );
                console.log('Filtered appointments:', appointments.length, appointments);
            }
        } catch (error) {
            console.error('Error in loadAppointments:', error);
        }
    };
    
    // Ensure getStartOfWeek returns Monday at 00:00:00
    window.getStartOfWeek = function(date) {
        const d = new Date(date);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust for Sunday
        d.setDate(diff);
        d.setHours(0, 0, 0, 0); // Set to start of day
        return d;
    };
    
    console.log('Calendar view fixes loaded!');
})();