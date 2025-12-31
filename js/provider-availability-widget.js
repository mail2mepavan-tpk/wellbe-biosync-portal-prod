// Provider Availability Widget
// Shows a mini calendar with available time slots for the selected provider

(function() {
    'use strict';
    
    console.log('Provider Availability Widget loaded');
    
    let currentProvider = null;
    let currentDate = null;
    let currentService = null;
    
    // Create the availability widget HTML
    function createAvailabilityWidget() {
        const widget = document.createElement('div');
        widget.id = 'availability-widget';
        widget.className = 'availability-widget';
        widget.style.display = 'none';
        widget.innerHTML = `
            <div class="availability-header">
                <h3>Select Available Time</h3>
                <button class="close-widget" onclick="closeAvailabilityWidget()">×</button>
            </div>
            <div class="availability-content">
                <div class="week-selector">
                    <button class="week-nav prev" onclick="previousWeek()">‹</button>
                    <span class="week-display"></span>
                    <button class="week-nav next" onclick="nextWeek()">›</button>
                </div>
                <div class="availability-grid">
                    <div class="loading">Loading availability...</div>
                </div>
            </div>
        `;
        document.body.appendChild(widget);
        
        // Add styles
        const style = document.createElement('style');
        style.textContent = `
            .availability-widget {
                position: fixed;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                background: white;
                border-radius: 12px;
                box-shadow: 0 10px 40px rgba(0,0,0,0.3);
                width: 90%;
                max-width: 600px;
                max-height: 80vh;
                overflow: hidden;
                z-index: 10000;
            }
            
            .availability-header {
                background: #3E5B3D;
                color: white;
                padding: 1rem 1.5rem;
                display: flex;
                justify-content: space-between;
                align-items: center;
            }
            
            .availability-header h3 {
                margin: 0;
                font-size: 1.2rem;
            }
            
            .close-widget {
                background: none;
                border: none;
                color: white;
                font-size: 1.5rem;
                cursor: pointer;
                padding: 0;
                width: 30px;
                height: 30px;
                display: flex;
                align-items: center;
                justify-content: center;
                border-radius: 50%;
                transition: background 0.2s;
            }
            
            .close-widget:hover {
                background: rgba(255,255,255,0.2);
            }
            
            .availability-content {
                padding: 1.5rem;
                max-height: calc(80vh - 80px);
                overflow-y: auto;
            }
            
            .week-selector {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 1.5rem;
                padding: 0.5rem;
                background: #f8f9fa;
                border-radius: 8px;
            }
            
            .week-nav {
                background: #3E5B3D;
                color: white;
                border: none;
                padding: 0.5rem 1rem;
                border-radius: 4px;
                cursor: pointer;
                font-size: 1.2rem;
                transition: background 0.2s;
            }
            
            .week-nav:hover {
                background: #2d4a2c;
            }
            
            .week-display {
                font-weight: 600;
                color: #333;
            }
            
            .availability-grid {
                display: grid;
                gap: 1rem;
            }
            
            .day-column {
                border: 1px solid #e0e0e0;
                border-radius: 8px;
                overflow: hidden;
            }
            
            .day-header {
                background: #f8f9fa;
                padding: 0.75rem;
                text-align: center;
                font-weight: 600;
                border-bottom: 1px solid #e0e0e0;
            }
            
            .day-header.today {
                background: #3E5B3D;
                color: white;
            }
            
            .time-slots {
                padding: 0.5rem;
                display: flex;
                flex-wrap: wrap;
                gap: 0.5rem;
                min-height: 60px;
            }
            
            .time-slot {
                background: #e8f5e9;
                border: 1px solid #4caf50;
                color: #2e7d32;
                padding: 0.5rem 1rem;
                border-radius: 4px;
                cursor: pointer;
                font-size: 0.9rem;
                transition: all 0.2s;
                flex: 0 0 auto;
            }
            
            .time-slot:hover {
                background: #4caf50;
                color: white;
                transform: translateY(-2px);
                box-shadow: 0 2px 5px rgba(0,0,0,0.2);
            }
            
            .time-slot.booked {
                background: #f5f5f5;
                border-color: #ccc;
                color: #999;
                cursor: not-allowed;
                opacity: 0.6;
            }
            
            .time-slot.booked:hover {
                background: #f5f5f5;
                color: #999;
                transform: none;
                box-shadow: none;
            }
            
            .no-slots {
                color: #999;
                font-style: italic;
                text-align: center;
                padding: 1rem;
            }
            
            .loading {
                text-align: center;
                padding: 2rem;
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
        `;
        document.head.appendChild(style);
        
        // Create backdrop
        const backdrop = document.createElement('div');
        backdrop.className = 'widget-backdrop';
        backdrop.style.display = 'none';
        backdrop.onclick = closeAvailabilityWidget;
        document.body.appendChild(backdrop);
    }
    
    // Show availability widget
    window.showAvailabilityWidget = async function(providerId, serviceId, date) {
        console.log('Showing availability for provider:', providerId, 'service:', serviceId, 'date:', date);
        
        currentProvider = providerId;
        currentService = serviceId;
        currentDate = date ? new Date(date) : new Date();
        
        // Show widget and backdrop
        const widget = document.getElementById('availability-widget');
        const backdrop = document.querySelector('.widget-backdrop');
        
        if (!widget) {
            createAvailabilityWidget();
            return showAvailabilityWidget(providerId, serviceId, date);
        }
        
        widget.style.display = 'block';
        backdrop.style.display = 'block';
        
        // Load availability
        await loadProviderAvailability();
    };
    
    // Close widget
    window.closeAvailabilityWidget = function() {
        const widget = document.getElementById('availability-widget');
        const backdrop = document.querySelector('.widget-backdrop');
        
        if (widget) widget.style.display = 'none';
        if (backdrop) backdrop.style.display = 'none';
    };
    
    // Load provider availability
    async function loadProviderAvailability() {
        const grid = document.querySelector('.availability-grid');
        grid.innerHTML = '<div class="loading">Loading availability...</div>';
        
        try {
            // Get provider details
            const { data: provider } = await window.supabase
                .from('staff')
                .select('*')
                .eq('id', currentProvider)
                .single();
            
            if (!provider) {
                grid.innerHTML = '<div class="no-slots">Provider not found</div>';
                return;
            }
            
            // Get provider's schedule from service_assignments
            const { data: assignments } = await window.supabase
                .from('staff')
                .select('service_assignments')
                .eq('id', currentProvider)
                .single();
            
            const schedule = assignments?.service_assignments || {};
            
            // Get week range
            const weekStart = getStartOfWeek(currentDate);
            const weekEnd = new Date(weekStart);
            weekEnd.setDate(weekEnd.getDate() + 6);
            
            // Update week display
            const weekDisplay = document.querySelector('.week-display');
            weekDisplay.textContent = `${formatDate(weekStart)} - ${formatDate(weekEnd)}`;
            
            // Get existing appointments for the week
            const { data: appointments } = await window.supabase
                .from('appointments')
                .select('*')
                .eq('provider_id', currentProvider)
                .gte('appointment_date', weekStart.toISOString().split('T')[0])
                .lte('appointment_date', weekEnd.toISOString().split('T')[0])
                .neq('status', 'cancelled');
            
            // Build availability grid
            let html = '';
            const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            
            for (let i = 0; i < 7; i++) {
                const dayDate = new Date(weekStart);
                dayDate.setDate(weekStart.getDate() + i);
                const dateStr = dayDate.toISOString().split('T')[0];
                const dayName = days[i];
                const isToday = dayDate.getTime() === today.getTime();
                const isPast = dayDate < today;
                
                html += `<div class="day-column">
                    <div class="day-header ${isToday ? 'today' : ''}">
                        ${dayName}<br>
                        <small>${dayDate.getMonth() + 1}/${dayDate.getDate()}</small>
                    </div>
                    <div class="time-slots">`;
                
                if (isPast) {
                    html += '<div class="no-slots">Past date</div>';
                } else {
                    // Get provider's schedule for this day
                    const daySchedule = getDaySchedule(schedule, dayName.toLowerCase());
                    
                    if (!daySchedule || !daySchedule.enabled) {
                        html += '<div class="no-slots">Not available</div>';
                    } else {
                        // Generate time slots
                        const slots = generateTimeSlots(daySchedule.startTime, daySchedule.endTime);
                        const dayAppointments = appointments?.filter(apt => apt.appointment_date === dateStr) || [];
                        
                        if (slots.length === 0) {
                            html += '<div class="no-slots">No slots available</div>';
                        } else {
                            slots.forEach(slot => {
                                const isBooked = dayAppointments.some(apt => apt.appointment_time === slot);
                                html += `<button class="time-slot ${isBooked ? 'booked' : ''}" 
                                    onclick="selectTimeSlot('${dateStr}', '${slot}')" 
                                    ${isBooked ? 'disabled' : ''}>
                                    ${slot}
                                </button>`;
                            });
                        }
                    }
                }
                
                html += '</div></div>';
            }
            
            grid.innerHTML = html;
            
        } catch (error) {
            console.error('Error loading availability:', error);
            grid.innerHTML = '<div class="no-slots">Error loading availability</div>';
        }
    }
    
    // Get start of week (Monday)
    function getStartOfWeek(date) {
        const d = new Date(date);
        const day = d.getDay();
        const diff = d.getDate() - day + (day === 0 ? -6 : 1);
        d.setDate(diff);
        d.setHours(0, 0, 0, 0);
        return d;
    }
    
    // Format date
    function formatDate(date) {
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
    
    // Get day schedule
    function getDaySchedule(schedule, dayName) {
        // Look for service-specific schedule first
        for (const [serviceId, serviceSchedule] of Object.entries(schedule)) {
            if (serviceSchedule.schedule && serviceSchedule.schedule[dayName]) {
                return serviceSchedule.schedule[dayName];
            }
        }
        return null;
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
    
    // Select time slot
    window.selectTimeSlot = function(date, time) {
        console.log('Selected time slot:', date, time);
        
        // Update the date and time fields in the form
        const dateField = document.getElementById('date');
        const timeField = document.getElementById('time');
        
        if (dateField) dateField.value = date;
        if (timeField) timeField.value = time;
        
        // Close the widget
        closeAvailabilityWidget();
    };
    
    // Navigate weeks
    window.previousWeek = function() {
        currentDate.setDate(currentDate.getDate() - 7);
        loadProviderAvailability();
    };
    
    window.nextWeek = function() {
        currentDate.setDate(currentDate.getDate() + 7);
        loadProviderAvailability();
    };
    
    // Override the time field click behavior
    document.addEventListener('DOMContentLoaded', function() {
        setTimeout(() => {
            const timeField = document.getElementById('time');
            const dateField = document.getElementById('date');
            const providerField = document.getElementById('provider');
            const serviceField = document.getElementById('service');
            
            if (timeField) {
                // Remove the dropdown and make it read-only
                timeField.style.cursor = 'pointer';
                timeField.readOnly = true;
                timeField.placeholder = 'Click to select available time';
                
                // Add click handler
                timeField.addEventListener('click', function(e) {
                    e.preventDefault();
                    
                    const providerId = providerField?.value;
                    const serviceId = serviceField?.value;
                    const date = dateField?.value;
                    
                    if (!providerId) {
                        alert('Please select a provider first');
                        return;
                    }
                    
                    if (!serviceId) {
                        alert('Please select a service first');
                        return;
                    }
                    
                    showAvailabilityWidget(providerId, serviceId, date);
                });
                
                // Also update when provider or date changes
                if (providerField) {
                    providerField.addEventListener('change', function() {
                        timeField.value = ''; // Clear selected time
                    });
                }
                
                if (dateField) {
                    dateField.addEventListener('change', function() {
                        timeField.value = ''; // Clear selected time
                    });
                }
            }
        }, 1000);
    });
    
    console.log('Provider Availability Widget initialized');
})();