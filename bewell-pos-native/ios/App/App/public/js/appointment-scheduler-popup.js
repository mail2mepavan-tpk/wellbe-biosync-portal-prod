// Appointment Scheduler Popup for Master Patient Database
console.log('Appointment Scheduler Popup loading...');

// Create appointment scheduler popup
window.openAppointmentScheduler = function(patientId) {
    console.log('Opening appointment scheduler for patient:', patientId);
    
    // Get patient info
    let patient = window.allPatients?.find(p => p.id === patientId);
    if (!patient && window.currentPatient && window.currentPatient.id === patientId) {
        patient = window.currentPatient;
    }
    
    if (!patient) {
        alert('Patient not found');
        return;
    }
    
    // Remove any existing scheduler
    const existingScheduler = document.getElementById('appointment-scheduler-popup');
    if (existingScheduler) {
        existingScheduler.remove();
    }
    
    // Create modal
    const modal = document.createElement('div');
    modal.id = 'appointment-scheduler-popup';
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
    
    // Get current date info
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    
    modal.innerHTML = `
        <div style="background: white; border-radius: 12px; width: 90%; max-width: 800px; max-height: 90vh; overflow: hidden; display: flex; flex-direction: column; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);">
            <div style="padding: 20px; background: #6B46C1; color: white; display: flex; justify-content: space-between; align-items: center;">
                <h2 style="margin: 0;">Schedule Appointment for ${patient.first_name} ${patient.last_name}</h2>
                <button onclick="closeAppointmentScheduler()" style="background: none; border: none; color: white; font-size: 24px; cursor: pointer;">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            
            <div style="display: flex; flex: 1; overflow: hidden;">
                <!-- Calendar Section -->
                <div style="flex: 1; padding: 20px; border-right: 1px solid #e5e7eb;">
                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                        <h3 style="margin: 0;" id="scheduler-month-year">${getMonthName(currentMonth)} ${currentYear}</h3>
                        <div>
                            <button onclick="changeSchedulerMonth(-1)" style="background: #f3f4f6; border: none; padding: 8px 12px; cursor: pointer; border-radius: 4px; margin-right: 5px;">
                                <i class="fas fa-chevron-left"></i>
                            </button>
                            <button onclick="changeSchedulerMonth(1)" style="background: #f3f4f6; border: none; padding: 8px 12px; cursor: pointer; border-radius: 4px;">
                                <i class="fas fa-chevron-right"></i>
                            </button>
                        </div>
                    </div>
                    
                    <div id="scheduler-calendar-grid" style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 5px;">
                        <!-- Calendar will be rendered here -->
                    </div>
                </div>
                
                <!-- Time Slots Section -->
                <div style="flex: 1; padding: 20px; overflow-y: auto;">
                    <h3 style="margin: 0 0 15px 0;">
                        <span id="selected-date-label">Select a date</span>
                    </h3>
                    <div id="time-slots-container">
                        <p style="text-align: center; color: #6b7280; padding: 40px;">
                            <i class="fas fa-calendar-day" style="font-size: 48px; opacity: 0.3; display: block; margin-bottom: 10px;"></i>
                            Please select a date from the calendar
                        </p>
                    </div>
                </div>
            </div>
            
            <!-- Appointment Details Form -->
            <div id="appointment-details-form" style="display: none; padding: 20px; border-top: 1px solid #e5e7eb; background: #f9fafb;">
                <h3 style="margin: 0 0 15px 0;">Appointment Details</h3>
                <div style="background: #fef3c7; border: 1px solid #fbbf24; border-radius: 6px; padding: 12px; margin-bottom: 15px;">
                    <div style="display: flex; align-items: center; gap: 10px;">
                        <i class="fas fa-clock" style="color: #f59e0b;"></i>
                        <label style="font-weight: 600; margin: 0;">Timezone:</label>
                        <select id="scheduler-timezone" style="flex: 1; padding: 6px; border: 1px solid #e5e7eb; border-radius: 4px;" onchange="updateTimezoneInfo()">
                            <option value="local">My Current Location (${Intl.DateTimeFormat().resolvedOptions().timeZone})</option>
                            <option value="America/New_York">Eastern Time (New York)</option>
                            <option value="America/Chicago">Central Time (Chicago)</option>
                            <option value="America/Denver">Mountain Time (Denver)</option>
                            <option value="America/Los_Angeles">Pacific Time (Los Angeles)</option>
                            <option value="clinic">Clinic Timezone (Eastern)</option>
                        </select>
                    </div>
                    <div id="timezone-info" style="font-size: 0.85rem; margin-top: 8px; color: #92400e;"></div>
                </div>
                <div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px;">
                    <div>
                        <label style="display: block; margin-bottom: 5px; font-weight: 600;">Service</label>
                        <select id="scheduler-service" style="width: 100%; padding: 8px; border: 1px solid #e5e7eb; border-radius: 4px;" onchange="updateSchedulerDuration()">
                            <option value="">Select a service...</option>
                            <option value="chiropractic">Chiropractic</option>
                            <option value="massage">Massage</option>
                            <option value="acupuncture">Acupuncture</option>
                            <option value="cupping">Cupping</option>
                            <option value="dry_needling">Dry Needling</option>
                            <option value="colon_hydrotherapy">Colon Hydrotherapy</option>
                            <option value="iv_nutrition">IV Nutrition</option>
                            <option value="peptide">Peptide Therapy</option>
                            <option value="blood_lab">Blood Lab</option>
                            <option value="biosync">BioSync</option>
                            <option value="total_transformation">Total Transformation</option>
                        </select>
                    </div>
                    <div>
                        <label style="display: block; margin-bottom: 5px; font-weight: 600;">Provider</label>
                        <select id="scheduler-provider" style="width: 100%; padding: 8px; border: 1px solid #e5e7eb; border-radius: 4px;">
                            <option value="">Select provider...</option>
                        </select>
                    </div>
                    <div>
                        <label style="display: block; margin-bottom: 5px; font-weight: 600;">Duration</label>
                        <select id="scheduler-duration" style="width: 100%; padding: 8px; border: 1px solid #e5e7eb; border-radius: 4px;">
                            <option value="1">1 minute</option>
                            <option value="5">5 minutes</option>
                            <option value="10">10 minutes</option>
                            <option value="15">15 minutes</option>
                            <option value="20">20 minutes</option>
                            <option value="30" selected>30 minutes</option>
                            <option value="45">45 minutes</option>
                            <option value="60">60 minutes</option>
                            <option value="90">90 minutes</option>
                            <option value="120">120 minutes</option>
                        </select>
                    </div>
                    <div>
                        <label style="display: block; margin-bottom: 5px; font-weight: 600;">Location</label>
                        <select id="scheduler-location" style="width: 100%; padding: 8px; border: 1px solid #e5e7eb; border-radius: 4px;" onchange="loadSchedulerProviders()">
                            <option value="Birmingham">Birmingham</option>
                            <option value="Berkley">Berkley</option>
                            <option value="UWM">UWM</option>
                        </select>
                    </div>
                </div>
                <div style="margin-top: 15px;">
                    <label style="display: block; margin-bottom: 5px; font-weight: 600;">Notes</label>
                    <textarea id="scheduler-notes" rows="3" placeholder="Additional notes..." style="width: 100%; padding: 8px; border: 1px solid #e5e7eb; border-radius: 4px;"></textarea>
                </div>
                <div style="margin-top: 20px; display: flex; justify-content: flex-end; gap: 10px;">
                    <button onclick="closeAppointmentScheduler()" style="padding: 10px 20px; border: 1px solid #e5e7eb; background: white; border-radius: 6px; cursor: pointer;">
                        Cancel
                    </button>
                    <button onclick="saveScheduledAppointment('${patientId}')" style="padding: 10px 20px; background: #6B46C1; color: white; border: none; border-radius: 6px; cursor: pointer;">
                        <i class="fas fa-save"></i> Schedule Appointment
                    </button>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Initialize calendar
    window.schedulerCurrentMonth = currentMonth;
    window.schedulerCurrentYear = currentYear;
    window.schedulerSelectedDate = null;
    window.schedulerSelectedTime = null;
    
    // Set default location from user preferences
    const user = JSON.parse(localStorage.getItem('bewell_user') || '{}');
    if (user.location) {
        document.getElementById('scheduler-location').value = user.location;
    }
    
    renderSchedulerCalendar();
    loadSchedulerProviders();
};

// Close scheduler
window.closeAppointmentScheduler = function() {
    const modal = document.getElementById('appointment-scheduler-popup');
    if (modal) {
        modal.remove();
    }
};

// Change month in scheduler
window.changeSchedulerMonth = function(direction) {
    window.schedulerCurrentMonth += direction;
    
    if (window.schedulerCurrentMonth < 0) {
        window.schedulerCurrentMonth = 11;
        window.schedulerCurrentYear--;
    } else if (window.schedulerCurrentMonth > 11) {
        window.schedulerCurrentMonth = 0;
        window.schedulerCurrentYear++;
    }
    
    renderSchedulerCalendar();
};

// Render calendar grid
function renderSchedulerCalendar() {
    const grid = document.getElementById('scheduler-calendar-grid');
    const monthYearLabel = document.getElementById('scheduler-month-year');
    
    monthYearLabel.textContent = `${getMonthName(window.schedulerCurrentMonth)} ${window.schedulerCurrentYear}`;
    
    // Clear grid
    grid.innerHTML = '';
    
    // Add day headers
    const dayHeaders = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    dayHeaders.forEach(day => {
        const header = document.createElement('div');
        header.style.cssText = 'text-align: center; font-weight: 600; color: #6b7280; font-size: 0.875rem; padding: 5px;';
        header.textContent = day;
        grid.appendChild(header);
    });
    
    // Get first day of month
    const firstDay = new Date(window.schedulerCurrentYear, window.schedulerCurrentMonth, 1).getDay();
    const daysInMonth = new Date(window.schedulerCurrentYear, window.schedulerCurrentMonth + 1, 0).getDate();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    // Add empty cells for days before month starts
    for (let i = 0; i < firstDay; i++) {
        const emptyCell = document.createElement('div');
        grid.appendChild(emptyCell);
    }
    
    // Add days
    for (let day = 1; day <= daysInMonth; day++) {
        const dayCell = document.createElement('div');
        const cellDate = new Date(window.schedulerCurrentYear, window.schedulerCurrentMonth, day);
        cellDate.setHours(0, 0, 0, 0);
        
        const isPast = cellDate < today;
        const isToday = cellDate.getTime() === today.getTime();
        const isSelected = window.schedulerSelectedDate && 
                         cellDate.getTime() === new Date(window.schedulerSelectedDate).setHours(0, 0, 0, 0);
        
        dayCell.style.cssText = `
            text-align: center;
            padding: 10px;
            border-radius: 8px;
            cursor: ${isPast ? 'not-allowed' : 'pointer'};
            background: ${isSelected ? '#6B46C1' : isToday ? '#e0e7ff' : 'white'};
            color: ${isSelected ? 'white' : isPast ? '#d1d5db' : '#1f2937'};
            border: 1px solid ${isToday ? '#6B46C1' : '#e5e7eb'};
            transition: all 0.2s;
            ${!isPast ? 'hover:background-color: #f3f4f6;' : ''}
        `;
        
        dayCell.textContent = day;
        
        if (!isPast) {
            dayCell.onclick = () => selectSchedulerDate(cellDate);
        }
        
        grid.appendChild(dayCell);
    }
}

// Select date and load time slots
async function selectSchedulerDate(date) {
    window.schedulerSelectedDate = date;
    renderSchedulerCalendar();
    
    const selectedDateLabel = document.getElementById('selected-date-label');
    selectedDateLabel.textContent = date.toLocaleDateString('en-US', { 
        weekday: 'long', 
        month: 'long', 
        day: 'numeric', 
        year: 'numeric' 
    });
    
    // Load time slots
    await loadTimeSlots(date);
}

// Load available time slots
async function loadTimeSlots(date) {
    const container = document.getElementById('time-slots-container');
    container.innerHTML = '<p style="text-align: center; color: #6b7280;">Loading available times...</p>';
    
    try {
        // Get existing appointments for this date
        const startOfDay = new Date(date);
        startOfDay.setHours(0, 0, 0, 0);
        const endOfDay = new Date(date);
        endOfDay.setHours(23, 59, 59, 999);
        
        const { data: appointments, error } = await supabase
            .from('appointments')
            .select('*')
            .gte('start_time', startOfDay.toISOString())
            .lte('start_time', endOfDay.toISOString());
        
        if (error) throw error;
        
        // Filter out cancelled appointments
        const activeAppointments = (appointments || []).filter(apt => 
            apt.status !== 'cancelled' && apt.status !== 'canceled'
        );
        
        // Generate time slots
        const slots = generateTimeSlots(date, activeAppointments);
        
        // Display slots
        container.innerHTML = '';
        
        if (slots.length === 0) {
            container.innerHTML = '<p style="text-align: center; color: #6b7280; padding: 40px;">No available time slots for this date</p>';
            return;
        }
        
        const slotsGrid = document.createElement('div');
        slotsGrid.style.cssText = 'display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;';
        
        slots.forEach(slot => {
            const slotButton = document.createElement('button');
            slotButton.style.cssText = `
                padding: 12px;
                border: 1px solid ${slot.available ? '#e5e7eb' : '#fee2e2'};
                background: ${slot.available ? 'white' : '#fef2f2'};
                border-radius: 8px;
                cursor: ${slot.available ? 'pointer' : 'not-allowed'};
                transition: all 0.2s;
                ${slot.available ? 'hover:background-color: #f3f4f6; hover:border-color: #6B46C1;' : ''}
                ${window.schedulerSelectedTime === slot.time ? 'background: #6B46C1; color: white; border-color: #6B46C1;' : ''}
            `;
            
            slotButton.innerHTML = `
                <div style="font-weight: 600;">${slot.time}</div>
                <div style="font-size: 0.75rem; margin-top: 4px; opacity: 0.7;">
                    ${slot.available ? 'Available' : 'Booked'}
                </div>
            `;
            
            if (slot.available) {
                slotButton.onclick = () => selectTimeSlot(slot.time);
            }
            
            slotsGrid.appendChild(slotButton);
        });
        
        container.appendChild(slotsGrid);
        
    } catch (error) {
        console.error('Error loading time slots:', error);
        container.innerHTML = '<p style="text-align: center; color: #dc2626;">Error loading time slots</p>';
    }
}

// Generate time slots
function generateTimeSlots(date, existingAppointments) {
    const slots = [];
    const startHour = 9; // 9 AM
    const endHour = 17; // 5 PM
    const slotDuration = 30; // 30 minutes
    
    for (let hour = startHour; hour < endHour; hour++) {
        for (let minutes = 0; minutes < 60; minutes += slotDuration) {
            const slotStart = new Date(date);
            slotStart.setHours(hour, minutes, 0, 0);
            
            const slotEnd = new Date(slotStart);
            slotEnd.setMinutes(slotEnd.getMinutes() + slotDuration);
            
            // Check if slot conflicts with existing appointments
            const hasConflict = existingAppointments.some(apt => {
                const aptStart = new Date(apt.start_time);
                const aptEnd = new Date(apt.end_time);
                return (slotStart < aptEnd && slotEnd > aptStart);
            });
            
            slots.push({
                time: slotStart.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
                datetime: slotStart,
                available: !hasConflict
            });
        }
    }
    
    return slots;
}

// Select time slot
function selectTimeSlot(time) {
    window.schedulerSelectedTime = time;
    
    // Re-render slots to show selection
    loadTimeSlots(window.schedulerSelectedDate);
    
    // Show appointment details form
    document.getElementById('appointment-details-form').style.display = 'block';
}

// Save scheduled appointment
window.saveScheduledAppointment = async function(patientId) {
    if (!window.schedulerSelectedDate || !window.schedulerSelectedTime) {
        alert('Please select a date and time');
        return;
    }
    
    const service = document.getElementById('scheduler-service').value;
    const providerSelect = document.getElementById('scheduler-provider');
    const provider = providerSelect.options[providerSelect.selectedIndex]?.text || '';
    const providerId = providerSelect.value;
    const duration = parseInt(document.getElementById('scheduler-duration').value);
    const location = document.getElementById('scheduler-location').value;
    const notes = document.getElementById('scheduler-notes').value;
    
    if (!service) {
        alert('Please select a service');
        return;
    }
    
    // Get patient info
    const patient = window.allPatients?.find(p => p.id === patientId) || window.currentPatient;
    
    // Get user info from localStorage
    const user = JSON.parse(localStorage.getItem('bewell_user') || '{}');
    
    // Get selected timezone
    const timezoneSelect = document.getElementById('scheduler-timezone');
    const selectedTimezone = timezoneSelect.value;
    
    // Create start and end times
    const [time, period] = window.schedulerSelectedTime.split(' ');
    const [hours, minutes] = time.split(':').map(n => parseInt(n));
    const startTime = new Date(window.schedulerSelectedDate);
    startTime.setHours(period === 'PM' && hours !== 12 ? hours + 12 : hours === 12 && period === 'AM' ? 0 : hours);
    startTime.setMinutes(minutes);
    
    const endTime = new Date(startTime);
    endTime.setMinutes(endTime.getMinutes() + duration);
    
    // Handle timezone conversion
    let adjustedStartTime = startTime;
    let adjustedEndTime = endTime;
    
    if (selectedTimezone === 'clinic' || selectedTimezone === 'America/New_York') {
        // Convert to Eastern Time
        const userOffset = startTime.getTimezoneOffset(); // in minutes
        const easternOffset = getEasternOffset(startTime); // function to calculate ET offset
        const offsetDiff = userOffset - easternOffset;
        
        if (offsetDiff !== 0) {
            adjustedStartTime = new Date(startTime.getTime() - (offsetDiff * 60 * 1000));
            adjustedEndTime = new Date(endTime.getTime() - (offsetDiff * 60 * 1000));
        }
    }
    
    // Provider ID is already available from dropdown value
    
    // Get proper service name from service dropdown
    const serviceSelect = document.getElementById('scheduler-service');
    const serviceName = serviceSelect.options[serviceSelect.selectedIndex].text;
    
    try {
        // Save appointment matching calendar structure exactly
        const { data, error } = await supabase
            .from('appointments')
            .insert({
                patient_id: patientId,
                start_time: adjustedStartTime.toISOString(),
                end_time: adjustedEndTime.toISOString(),
                location: location,
                service_key: service,
                service_name: serviceName,
                provider: provider || null,
                notes: notes || '',  // Use empty string instead of null
                status: 'scheduled',
                meta: {
                    patient_name: patient ? `${patient.first_name} ${patient.last_name}` : 'Unknown',
                    provider_id: providerId,
                    staff_id: providerId,
                    created_by: user.username || user.email || 'unknown',
                    is_temp_patient: false  // Always false since we have patient ID
                }
            });
        
        if (error) throw error;
        
        // Close modal
        closeAppointmentScheduler();
        
        // Refresh appointments if modal is open
        if (document.getElementById('appointments-sliding-panel')) {
            window.openAppointmentsPanel(patientId);
        }
        
        // Refresh appointment summary
        if (window.loadAppointmentSummary) {
            window.loadAppointmentSummary(patientId);
        }
        
        // Show success message
        if (window.showToast) {
            window.showToast('Appointment scheduled successfully!', 'success');
        } else {
            alert('Appointment scheduled successfully!');
        }
        
    } catch (error) {
        console.error('Error scheduling appointment:', error);
        alert('Failed to schedule appointment: ' + error.message);
    }
};

// Helper function to get month name
function getMonthName(monthIndex) {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 
                   'July', 'August', 'September', 'October', 'November', 'December'];
    return months[monthIndex];
}

// Load providers for selected location
window.loadSchedulerProviders = async function() {
    const location = document.getElementById('scheduler-location').value;
    const providerSelect = document.getElementById('scheduler-provider');
    
    // Clear current options
    providerSelect.innerHTML = '<option value="">Select provider...</option>';
    
    try {
        // Load staff members for this location
        const { data: staffMembers, error } = await supabase
            .from('staff_members')
            .select('*')
            .eq('location', location)
            .eq('is_active', true)
            .order('first_name');
        
        if (!error && staffMembers) {
            staffMembers.forEach(staff => {
                const option = document.createElement('option');
                option.value = staff.id;
                option.text = `${staff.first_name} ${staff.last_name}`;
                providerSelect.appendChild(option);
            });
        }
    } catch (error) {
        console.log('Could not load providers:', error);
    }
};

// Update duration based on selected service
window.updateSchedulerDuration = async function() {
    const serviceKey = document.getElementById('scheduler-service').value;
    const durationSelect = document.getElementById('scheduler-duration');
    
    if (!serviceKey) return;
    
    try {
        // Try to get service duration from database
        const { data: service, error } = await supabase
            .from('services')
            .select('duration_minutes')
            .eq('key', serviceKey)
            .single();
        
        if (!error && service && service.duration_minutes) {
            durationSelect.value = service.duration_minutes.toString();
        } else {
            // Default durations if not in database
            const defaultDurations = {
                chiropractic: 30,
                massage: 60,
                acupuncture: 45,
                cupping: 30,
                dry_needling: 30,
                colon_hydrotherapy: 60,
                iv_nutrition: 60,
                peptide: 30,
                blood_lab: 15,
                biosync: 60,
                total_transformation: 60
            };
            
            if (defaultDurations[serviceKey]) {
                durationSelect.value = defaultDurations[serviceKey].toString();
            }
        }
    } catch (error) {
        console.log('Could not load service duration, using defaults');
    }
};

// Get Eastern Time offset for a given date (handles DST)
function getEasternOffset(date) {
    // Eastern Time is UTC-5 (EST) or UTC-4 (EDT)
    // Check if date is in DST
    const jan = new Date(date.getFullYear(), 0, 1);
    const jul = new Date(date.getFullYear(), 6, 1);
    const stdOffset = Math.max(jan.getTimezoneOffset(), jul.getTimezoneOffset());
    const isDST = date.getTimezoneOffset() < stdOffset;
    
    // In Eastern Time, DST is UTC-4, Standard is UTC-5
    return isDST ? 240 : 300; // in minutes (4 hours = 240, 5 hours = 300)
}

// Update timezone info display
window.updateTimezoneInfo = function() {
    const timezoneSelect = document.getElementById('scheduler-timezone');
    const infoDiv = document.getElementById('timezone-info');
    const selectedDate = window.schedulerSelectedDate || new Date();
    
    if (!infoDiv) return;
    
    if (timezoneSelect.value === 'clinic' || timezoneSelect.value === 'America/New_York') {
        const userOffset = new Date().getTimezoneOffset();
        const easternOffset = getEasternOffset(new Date());
        const hoursDiff = (userOffset - easternOffset) / 60;
        
        if (hoursDiff !== 0) {
            const ahead = hoursDiff > 0 ? 'behind' : 'ahead of';
            const hours = Math.abs(hoursDiff);
            infoDiv.innerHTML = `<i class="fas fa-info-circle"></i> You are ${hours} hour${hours !== 1 ? 's' : ''} ${ahead} Eastern Time. Appointment times will be adjusted to clinic timezone.`;
        } else {
            infoDiv.innerHTML = '<i class="fas fa-check-circle" style="color: #10b981;"></i> You are in the same timezone as the clinic.';
        }
    } else {
        infoDiv.innerHTML = '<i class="fas fa-info-circle"></i> Appointment will be scheduled in your current timezone and may appear differently in the clinic\'s calendar.';
    }
};

// Also update timezone info when opening scheduler
const originalOpenScheduler = window.openAppointmentScheduler;
window.openAppointmentScheduler = function(patientId) {
    originalOpenScheduler(patientId);
    setTimeout(() => {
        // Default to clinic timezone
        const timezoneSelect = document.getElementById('scheduler-timezone');
        if (timezoneSelect) {
            timezoneSelect.value = 'clinic';
            updateTimezoneInfo();
        }
    }, 100);
};

console.log('Appointment Scheduler Popup loaded!');