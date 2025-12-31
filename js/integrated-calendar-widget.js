// Integrated Calendar Widget
// Combines date and time selection into a single interactive calendar

(function() {
    'use strict';
    
    console.log('Integrated Calendar Widget loaded');
    
    let selectedDateTime = null;
    let currentProvider = null;
    let currentService = null;
    let currentMonth = new Date();
    
    // Make selectedDateTime accessible globally
    window.selectedDateTime = null;
    
    // Create the integrated calendar widget
    function createCalendarWidget() {
        const widget = document.createElement('div');
        widget.id = 'integrated-calendar-widget';
        widget.className = 'calendar-widget';
        widget.style.display = 'none';
        widget.innerHTML = `
            <div class="calendar-header">
                <h3>Select Appointment Date & Time</h3>
                <button class="close-widget" onclick="closeCalendarWidget()">×</button>
            </div>
            <div class="calendar-content">
                <div class="calendar-nav">
                    <button class="nav-btn prev" onclick="previousMonth()">‹</button>
                    <span class="month-display"></span>
                    <button class="nav-btn next" onclick="nextMonth()">›</button>
                </div>
                <div class="calendar-container">
                    <div class="calendar-grid">
                        <div class="loading">Loading availability...</div>
                    </div>
                    <div class="time-slots-container" style="display: none;">
                        <h4>Available Times</h4>
                        <div class="time-slots-grid"></div>
                    </div>
                </div>
                <div class="selected-datetime" style="display: none;">
                    <strong>Selected:</strong> <span id="selected-datetime-text"></span>
                    <button class="confirm-btn" onclick="confirmDateTime()">Confirm</button>
                </div>
            </div>
        `;
        document.body.appendChild(widget);
        
        // Add styles
        const style = document.createElement('style');
        style.textContent = `
            .calendar-widget {
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: white;
                border-radius: 12px;
                box-shadow: 0 10px 40px rgba(0,0,0,0.3);
                width: 90%;
                max-width: 800px;
                max-height: 90vh;
                overflow: hidden;
                z-index: 10000;
            }
            
            .calendar-header {
                background: #3E5B3D;
                color: white;
                padding: 1.5rem;
                display: flex;
                justify-content: space-between;
                align-items: center;
            }
            
            .calendar-header h3 {
                margin: 0;
                font-size: 1.3rem;
            }
            
            .close-widget {
                background: none;
                border: none;
                color: white;
                font-size: 1.5rem;
                cursor: pointer;
                padding: 0;
                width: 35px;
                height: 35px;
                display: flex;
                align-items: center;
                justify-content: center;
                border-radius: 50%;
                transition: background 0.2s;
            }
            
            .close-widget:hover {
                background: rgba(255,255,255,0.2);
            }
            
            .calendar-content {
                padding: 1.5rem;
                max-height: calc(90vh - 80px);
                overflow-y: auto;
            }
            
            .calendar-nav {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 1.5rem;
            }
            
            .nav-btn {
                background: #3E5B3D;
                color: white;
                border: none;
                width: 35px;
                height: 35px;
                border-radius: 50%;
                cursor: pointer;
                font-size: 1.2rem;
                display: flex;
                align-items: center;
                justify-content: center;
                transition: background 0.2s;
            }
            
            .nav-btn:hover {
                background: #2d4a2c;
            }
            
            .month-display {
                font-size: 1.2rem;
                font-weight: 600;
                color: #333;
            }
            
            .calendar-container {
                display: grid;
                grid-template-columns: 1fr 300px;
                gap: 2rem;
            }
            
            .calendar-grid {
                display: grid;
                grid-template-columns: repeat(7, 1fr);
                gap: 0.5rem;
            }
            
            .day-header {
                text-align: center;
                font-weight: 600;
                font-size: 0.9rem;
                color: #666;
                padding: 0.5rem;
            }
            
            .calendar-day {
                aspect-ratio: 1;
                border: 1px solid #e0e0e0;
                border-radius: 8px;
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                transition: all 0.2s;
                position: relative;
                background: white;
            }
            
            .calendar-day:hover {
                transform: scale(1.05);
                box-shadow: 0 4px 10px rgba(0,0,0,0.1);
            }
            
            .calendar-day.other-month {
                opacity: 0.3;
                cursor: default;
            }
            
            .calendar-day.other-month:hover {
                transform: none;
                box-shadow: none;
            }
            
            .calendar-day.past {
                background: #f5f5f5;
                color: #999;
                cursor: not-allowed;
            }
            
            .calendar-day.past:hover {
                transform: none;
                box-shadow: none;
            }
            
            .calendar-day.unavailable {
                background: #ffebee;
                color: #c62828;
                cursor: not-allowed;
            }
            
            .calendar-day.available {
                background: #e8f5e9;
                border-color: #4caf50;
                color: #2e7d32;
                font-weight: 600;
                cursor: pointer !important;
                transition: all 0.2s ease;
            }
            
            .calendar-day.available:hover {
                background: #c8e6c9;
                border-color: #388e3c;
                transform: scale(1.05);
            }
            
            .calendar-day.selected {
                background: #3E5B3D !important;
                color: white !important;
                border-color: #3E5B3D !important;
            }
            
            .calendar-day.today {
                border: 2px solid #3E5B3D;
                font-weight: 700;
            }
            
            .day-number {
                font-size: 1rem;
            }
            
            .availability-indicator {
                position: absolute;
                bottom: 2px;
                left: 50%;
                transform: translateX(-50%);
                width: 6px;
                height: 6px;
                border-radius: 50%;
                background: #4caf50;
            }
            
            .time-slots-container {
                background: #f8f9fa;
                padding: 1rem;
                border-radius: 8px;
            }
            
            .time-slots-container h4 {
                margin: 0 0 1rem 0;
                color: #333;
                font-size: 1rem;
            }
            
            .time-slots-grid {
                display: grid;
                grid-template-columns: repeat(2, 1fr);
                gap: 0.5rem;
                max-height: 400px;
                overflow-y: auto;
            }
            
            .time-slot {
                background: white;
                border: 1px solid #e0e0e0;
                padding: 0.75rem;
                text-align: center;
                border-radius: 6px;
                cursor: pointer;
                transition: all 0.2s;
                font-size: 0.9rem;
            }
            
            .time-slot:hover {
                background: #e8f5e9;
                border-color: #4caf50;
                transform: translateY(-2px);
                box-shadow: 0 2px 5px rgba(0,0,0,0.1);
            }
            
            .time-slot.selected {
                background: #3E5B3D;
                color: white;
                border-color: #3E5B3D;
            }
            
            .time-slot.booked {
                background: #f5f5f5;
                color: #999;
                cursor: not-allowed;
                opacity: 0.6;
            }
            
            .time-slot.booked:hover {
                background: #f5f5f5;
                transform: none;
                box-shadow: none;
            }
            
            .selected-datetime {
                margin-top: 1.5rem;
                padding: 1rem;
                background: #e8f5e9;
                border-radius: 8px;
                display: flex;
                justify-content: space-between;
                align-items: center;
            }
            
            .confirm-btn {
                background: #3E5B3D;
                color: white;
                border: none;
                padding: 0.75rem 2rem;
                border-radius: 6px;
                cursor: pointer;
                font-size: 1rem;
                font-weight: 600;
                transition: background 0.2s;
            }
            
            .confirm-btn:hover {
                background: #2d4a2c;
            }
            
            .loading {
                grid-column: span 7;
                text-align: center;
                padding: 3rem;
                color: #666;
            }
            
            .widget-backdrop {
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: rgba(0,0,0,0.5);
                z-index: 9999;
            }
            
            @media (max-width: 768px) {
                .calendar-container {
                    grid-template-columns: 1fr;
                }
                
                .time-slots-container {
                    margin-top: 1rem;
                }
            }
        `;
        document.head.appendChild(style);
        
        // Create backdrop
        const backdrop = document.createElement('div');
        backdrop.className = 'widget-backdrop';
        backdrop.style.display = 'none';
        backdrop.onclick = closeCalendarWidget;
        document.body.appendChild(backdrop);
    }
    
    // Show calendar widget
    window.showCalendarWidget = async function(providerId, serviceId) {
        console.log('Showing calendar for provider:', providerId, 'service:', serviceId);
        
        currentProvider = providerId;
        currentService = serviceId;
        selectedDateTime = null;
        window.selectedDateTime = null;
        
        // Show widget and backdrop
        const widget = document.getElementById('integrated-calendar-widget');
        const backdrop = document.querySelector('.widget-backdrop');
        
        if (!widget) {
            createCalendarWidget();
            return showCalendarWidget(providerId, serviceId);
        }
        
        widget.style.display = 'block';
        backdrop.style.display = 'block';
        
        // Hide time slots initially
        document.querySelector('.time-slots-container').style.display = 'none';
        document.querySelector('.selected-datetime').style.display = 'none';
        
        // Load calendar
        await loadCalendar();
    };
    
    // Close widget
    window.closeCalendarWidget = function() {
        const widget = document.getElementById('integrated-calendar-widget');
        const backdrop = document.querySelector('.widget-backdrop');
        
        if (widget) widget.style.display = 'none';
        if (backdrop) backdrop.style.display = 'none';
    };
    
    // Load calendar
    async function loadCalendar() {
        const grid = document.querySelector('.calendar-grid');
        grid.innerHTML = '<div class="loading">Loading calendar...</div>';
        
        try {
            // Get provider's schedule
            const { data: provider } = await window.supabase
                .from('staff')
                .select('*, service_assignments')
                .eq('id', currentProvider)
                .single();
            
            if (!provider) {
                grid.innerHTML = '<div class="loading">Provider not found</div>';
                return;
            }
            
            // Get appointments for the month
            const monthStart = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
            const monthEnd = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
            
            // Load appointments without status filter first
            const { data: appointments, error: apptError } = await window.supabase
                .from('appointments')
                .select('*')
                .eq('provider', currentProvider)
                .gte('start_time', monthStart.toISOString())
                .lte('start_time', monthEnd.toISOString());
            
            if (apptError) {
                console.error('Error loading appointments:', apptError);
            }
            
            // Filter out cancelled appointments in JavaScript
            const activeAppointments = appointments ? appointments.filter(apt => 
                apt.status !== 'cancelled' && apt.status !== 'no_show'
            ) : [];
            
            // Update month display
            document.querySelector('.month-display').textContent = 
                currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
            
            // Build calendar with active appointments only
            renderCalendar(provider, activeAppointments);
            
        } catch (error) {
            console.error('Error loading calendar:', error);
            grid.innerHTML = '<div class="loading">Error loading calendar</div>';
        }
    }
    
    // Render calendar
    function renderCalendar(provider, appointments) {
        const grid = document.querySelector('.calendar-grid');
        grid.innerHTML = '';
        
        // Add day headers
        const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        days.forEach(day => {
            const header = document.createElement('div');
            header.className = 'day-header';
            header.textContent = day;
            grid.appendChild(header);
        });
        
        // Get first day of month
        const firstDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
        const lastDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
        const startDate = new Date(firstDay);
        startDate.setDate(startDate.getDate() - firstDay.getDay());
        
        // Get provider's schedule
        const schedule = provider.service_assignments || {};
        
        // Today's date
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        // Generate calendar days
        for (let i = 0; i < 42; i++) {
            const date = new Date(startDate);
            date.setDate(startDate.getDate() + i);
            
            const dayDiv = document.createElement('div');
            dayDiv.className = 'calendar-day';
            
            // Check if it's in current month
            if (date.getMonth() !== currentMonth.getMonth()) {
                dayDiv.classList.add('other-month');
            }
            
            // Check if it's today
            if (date.getTime() === today.getTime()) {
                dayDiv.classList.add('today');
            }
            
            // Check if it's in the past
            if (date < today) {
                dayDiv.classList.add('past');
            } else {
                // Check availability for this day
                const dayName = days[date.getDay()].toLowerCase();
                const hasAvailability = checkDayAvailability(schedule, dayName);
                
                
                if (hasAvailability && date.getMonth() === currentMonth.getMonth()) {
                    dayDiv.classList.add('available');
                    dayDiv.style.cursor = 'pointer';
                    dayDiv.onclick = () => selectDate(date, provider, appointments);
                    
                    // Add availability indicator
                    const indicator = document.createElement('div');
                    indicator.className = 'availability-indicator';
                    dayDiv.appendChild(indicator);
                } else if (!hasAvailability && date >= today) {
                    dayDiv.classList.add('unavailable');
                }
            }
            
            const dayNumber = document.createElement('div');
            dayNumber.className = 'day-number';
            dayNumber.textContent = date.getDate();
            dayDiv.appendChild(dayNumber);
            
            grid.appendChild(dayDiv);
        }
    }
    
    // Check if provider works on this day
    function checkDayAvailability(schedule, dayName) {
        // If no schedule exists, default to available
        if (!schedule || !Array.isArray(schedule) || schedule.length === 0) {
            return true;
        }
        
        // Map day names from abbreviated to full names
        const dayMap = {
            'sun': 'sunday',
            'mon': 'monday',
            'tue': 'tuesday',
            'wed': 'wednesday',
            'thu': 'thursday',
            'fri': 'friday',
            'sat': 'saturday'
        };
        
        const fullDayName = dayMap[dayName] || dayName;
        
        // Get current location (default to Birmingham if not set)
        const currentLocation = localStorage.getItem('userLocation') || 'birmingham';
        const locationName = currentLocation.charAt(0).toUpperCase() + currentLocation.slice(1);
        
        // Check each service assignment
        for (const serviceAssignment of schedule) {
            // Check if this service is the one currently selected
            if (serviceAssignment.service_id === currentService || !currentService) {
                // Check each location for this service
                if (serviceAssignment.locations && Array.isArray(serviceAssignment.locations)) {
                    for (const location of serviceAssignment.locations) {
                        // Check if this is the current location
                        if (location.location === locationName || serviceAssignment.all_locations) {
                            // Check daily schedule if available
                            if (location.daily_schedule && location.daily_schedule[fullDayName]) {
                                const daySchedule = location.daily_schedule[fullDayName];
                                // Provider is available if not marked as off
                                if (!daySchedule.is_off) {
                                    return true;
                                }
                            } else if (location.days) {
                                // Fallback to legacy days array
                                const dayNameCapitalized = fullDayName.charAt(0).toUpperCase() + fullDayName.slice(1);
                                if (location.days.includes(dayNameCapitalized)) {
                                    return true;
                                }
                            }
                        }
                    }
                }
            }
        }
        
        return false;
    }
    
    // Select a date
    async function selectDate(date, provider, appointments) {
        // Remove previous selection
        document.querySelectorAll('.calendar-day.selected').forEach(el => {
            el.classList.remove('selected');
        });
        
        // Add selection to clicked date
        event.target.closest('.calendar-day').classList.add('selected');
        
        // Show time slots
        const timeSlotsContainer = document.querySelector('.time-slots-container');
        timeSlotsContainer.style.display = 'block';
        
        // Load time slots for this date
        loadTimeSlots(date, provider, appointments);
    }
    
    // Load time slots
    function loadTimeSlots(date, provider, appointments) {
        const grid = document.querySelector('.time-slots-grid');
        const dateStr = date.toISOString().split('T')[0];
        const dayName = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][date.getDay()];
        
        // Get current location
        const currentLocation = localStorage.getItem('userLocation') || 'birmingham';
        const locationName = currentLocation.charAt(0).toUpperCase() + currentLocation.slice(1);
        
        // Get schedule for this day
        const schedule = provider.service_assignments || [];
        let daySchedule = null;
        
        // Find the schedule for the current service and location
        for (const serviceAssignment of schedule) {
            if (serviceAssignment.service_id === currentService || !currentService) {
                if (serviceAssignment.locations) {
                    for (const location of serviceAssignment.locations) {
                        if (location.location === locationName || serviceAssignment.all_locations) {
                            // Check daily schedule
                            if (location.daily_schedule && location.daily_schedule[dayName]) {
                                const dayInfo = location.daily_schedule[dayName];
                                if (!dayInfo.is_off) {
                                    daySchedule = {
                                        enabled: true,
                                        startTime: dayInfo.start_time,
                                        endTime: dayInfo.end_time
                                    };
                                    break;
                                }
                            } else {
                                // Fallback to location times
                                daySchedule = {
                                    enabled: true,
                                    startTime: location.start_time || '09:00',
                                    endTime: location.end_time || '17:00'
                                };
                                break;
                            }
                        }
                    }
                }
                if (daySchedule) break;
            }
        }
        
        if (!daySchedule) {
            // Default schedule if none set - 9 AM to 5 PM
            console.log('Using default schedule for provider');
            daySchedule = {
                enabled: true,
                startTime: '09:00',
                endTime: '17:00'
            };
        }
        
        // Generate time slots
        const slots = generateTimeSlots(daySchedule.startTime, daySchedule.endTime);
        // Filter appointments for this specific date
        const dayAppointments = appointments.filter(apt => {
            const aptDate = new Date(apt.start_time);
            return aptDate.toISOString().split('T')[0] === dateStr;
        });
        
        grid.innerHTML = '';
        
        slots.forEach(slot => {
            // Check if this slot is booked
            const isBooked = dayAppointments.some(apt => {
                const aptTime = new Date(apt.start_time);
                const aptHour = aptTime.getHours();
                const aptMin = aptTime.getMinutes();
                const hour = aptHour % 12 || 12;
                const period = aptHour < 12 ? 'AM' : 'PM';
                const aptTimeStr = `${hour}:${aptMin.toString().padStart(2, '0')} ${period}`;
                return aptTimeStr === slot;
            });
            const slotDiv = document.createElement('div');
            slotDiv.className = `time-slot ${isBooked ? 'booked' : ''}`;
            slotDiv.textContent = slot;
            
            if (!isBooked) {
                slotDiv.onclick = () => selectTime(date, slot);
            }
            
            grid.appendChild(slotDiv);
        });
    }
    
    // Generate time slots
    function generateTimeSlots(startTime, endTime) {
        const slots = [];
        const [startHour, startMin] = startTime.split(':').map(Number);
        const [endHour, endMin] = endTime.split(':').map(Number);
        
        let currentHour = startHour;
        let currentMin = startMin;
        
        while (currentHour < endHour || (currentHour === endHour && currentMin < endMin)) {
            const hour = currentHour % 12 || 12;
            const period = currentHour < 12 ? 'AM' : 'PM';
            const timeStr = `${hour}:${currentMin.toString().padStart(2, '0')} ${period}`;
            slots.push(timeStr);
            
            // Increment by 30 minutes
            currentMin += 30;
            if (currentMin >= 60) {
                currentMin -= 60;
                currentHour++;
            }
        }
        
        return slots;
    }
    
    // Select time
    function selectTime(date, time) {
        // Remove previous selection
        document.querySelectorAll('.time-slot.selected').forEach(el => {
            el.classList.remove('selected');
        });
        
        // Add selection
        event.target.classList.add('selected');
        
        // Store selection
        selectedDateTime = {
            date: date.toISOString().split('T')[0],
            time: time
        };
        
        // Update global reference
        window.selectedDateTime = selectedDateTime;
        
        // Show confirmation
        const selectedDiv = document.querySelector('.selected-datetime');
        selectedDiv.style.display = 'flex';
        
        const dateStr = date.toLocaleDateString('en-US', { 
            weekday: 'long', 
            year: 'numeric', 
            month: 'long', 
            day: 'numeric' 
        });
        document.getElementById('selected-datetime-text').textContent = `${dateStr} at ${time}`;
    }
    
    // Confirm selection
    window.confirmDateTime = function() {
        if (!selectedDateTime) return;
        
        // Update form fields
        const dateField = document.getElementById('date');
        const timeField = document.getElementById('time');
        
        if (dateField) dateField.value = selectedDateTime.date;
        if (timeField) timeField.value = selectedDateTime.time;
        
        // Close widget
        closeCalendarWidget();
    };
    
    // Navigate months
    window.previousMonth = function() {
        currentMonth.setMonth(currentMonth.getMonth() - 1);
        loadCalendar();
    };
    
    window.nextMonth = function() {
        currentMonth.setMonth(currentMonth.getMonth() + 1);
        loadCalendar();
    };
    
    // Override date/time fields to use the integrated widget
    document.addEventListener('DOMContentLoaded', function() {
        setTimeout(() => {
            const dateField = document.getElementById('date');
            const timeField = document.getElementById('time');
            const providerField = document.getElementById('provider');
            const serviceField = document.getElementById('service');
            
            // Create a combined field
            if (dateField && timeField) {
                // Hide original fields
                dateField.style.display = 'none';
                timeField.style.display = 'none';
                
                // Create combined field
                const combinedField = document.createElement('input');
                combinedField.type = 'text';
                combinedField.id = 'datetime-combined';
                combinedField.placeholder = 'Click to select date and time';
                combinedField.readOnly = true;
                combinedField.style.cursor = 'pointer';
                combinedField.className = dateField.className || 'form-control';
                
                // Insert after the time field
                timeField.parentNode.insertBefore(combinedField, timeField.nextSibling);
                
                // Update combined field when values change
                function updateCombinedField() {
                    if (dateField.value && timeField.value) {
                        const date = new Date(dateField.value);
                        const dateStr = date.toLocaleDateString('en-US', { 
                            month: 'short', 
                            day: 'numeric',
                            year: 'numeric'
                        });
                        combinedField.value = `${dateStr} at ${timeField.value}`;
                    } else {
                        combinedField.value = '';
                    }
                }
                
                // Add click handler
                combinedField.addEventListener('click', function(e) {
                    e.preventDefault();
                    
                    const providerId = providerField?.value;
                    const serviceId = serviceField?.value;
                    
                    if (!providerId) {
                        alert('Please select a provider first');
                        return;
                    }
                    
                    if (!serviceId) {
                        alert('Please select a service first');
                        return;
                    }
                    
                    showCalendarWidget(providerId, serviceId);
                });
                
                // Watch for changes
                const observer = new MutationObserver(() => updateCombinedField());
                observer.observe(dateField, { attributes: true, attributeFilter: ['value'] });
                observer.observe(timeField, { attributes: true, attributeFilter: ['value'] });
                
                // Initial update
                updateCombinedField();
            }
        }, 1000);
    });
    
    console.log('Integrated Calendar Widget initialized');
})();