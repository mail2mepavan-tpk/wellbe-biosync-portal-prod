// Calendar Module JavaScript - PRODUCTION VERSION
// Version: 1.0.0

let currentView = 'month';
let currentDate = new Date();
let events = [];
let selectedEvent = null;
let supabase = null;
let eventReminders = []; // Store reminders for current event being edited
let reminderCheckInterval = null;

// Initialize calendar
document.addEventListener('DOMContentLoaded', async function() {
    await initializeCalendar();
    setupEventListeners();
    applyLocationFilter();
    startReminderCheck();
    
    // Make functions globally available for onclick handlers
    window.showEventDetails = showEventDetails;
    window.showDayEvents = showDayEvents;
    window.deleteEvent = deleteEvent;
    window.editEvent = editEvent;
    window.saveEvent = saveEvent;
    window.openCreateEvent = openCreateEvent;
    window.closeEventModal = closeEventModal;
    window.closeDetailsModal = closeDetailsModal;
    window.navigateCalendar = navigateCalendar;
    window.setView = setView;
    window.filterEventTypes = filterEventTypes;
    window.addReminder = addReminder;
    window.removeReminder = removeReminder;
    window.handleDayClick = handleDayClick;
});

// Initialize calendar with Supabase
async function initializeCalendar() {
    try {
        // Initialize Supabase
        supabase = await initializeSupabase();
        
        // Load user info
        const user = getCurrentUser();
        const usernameDisplay = document.querySelector('.username-display');
        const roleBadge = document.querySelector('.role-badge');
        
        if (usernameDisplay) usernameDisplay.textContent = user.name;
        if (roleBadge) roleBadge.textContent = user.role;
        
        // Apply permissions
        MarketingAuth.applyUIPermissions();
        
        // Load events and render
        await loadEvents();
        renderCalendar();
        
    } catch (error) {
        handleError(error, 'Calendar initialization');
    }
}

// Load events from Supabase
async function loadEvents() {
    console.log('loadEvents called');
    console.log('Supabase client:', supabase);
    
    try {
        // Load marketing campaigns
        console.log('Attempting to load from marketing_campaigns table...');
        const { data: campaignData, error: campaignError } = await supabase
            .from('marketing_campaigns')
            .select('*')
            .order('start_date', { ascending: true });
        
        console.log('Query result:', { data: campaignData, error: campaignError });
        
        if (campaignError) {
            console.error('Campaign error:', campaignError);
            throw campaignError;
        }
        
        // No separate holidays table - all events are in marketing_campaigns
        events = campaignData || [];
        
        // Log loaded events for debugging
        console.log(`Loaded ${events.length} events from marketing_campaigns`);
        
        // Log some sample events
        if (events.length > 0) {
            console.log('Sample events:', events.slice(0, 3).map(e => ({
                title: e.title,
                type: e.event_type,
                start_date: e.start_date,
                end_date: e.end_date,
                location: e.location,
                formatted: new Date(e.start_date).toISOString().split('T')[0]
            })));
        } else {
            console.log('No events found in database');
        }
        
    } catch (error) {
        console.error('Error loading events:', error);
        console.error('Error details:', error.message, error.code);
        events = [];
    }
}

// Save event to Supabase
async function saveEvent() {
    const form = document.getElementById('eventForm');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }
    
    const user = getCurrentUser();
    const eventData = {
        title: document.getElementById('eventTitle').value,
        description: document.getElementById('eventDescription').value,
        event_type: document.getElementById('eventType').value,
        start_date: new Date(document.getElementById('startDate').value).toISOString(),
        end_date: new Date(document.getElementById('endDate').value).toISOString(),
        all_day: document.getElementById('allDay').checked,
        location: document.getElementById('eventLocation').value,
        recurring_pattern: document.getElementById('recurringPattern').value,
        status: 'scheduled',
        budget: parseFloat(document.getElementById('eventBudget').value) || 0,
    };
    
    try {
        let savedEventId = null;
        
        if (selectedEvent) {
            // Check if it's a holiday
            if (selectedEvent.id && selectedEvent.id.toString().startsWith('holiday-')) {
                // Holidays are read-only in this interface
                alert('Holidays cannot be edited from the calendar. Please use the holiday management interface.');
                return;
            }
            
            // Update existing event
            const { error } = await supabase
                .from('marketing_campaigns')
                .update({
                    ...eventData,
                    updated_at: new Date().toISOString()
                })
                .eq('id', selectedEvent.id);
            
            if (error) throw error;
            
            savedEventId = selectedEvent.id;
            showNotification('Event updated successfully');
        } else {
            // Check if this is a recurring event
            if (eventData.recurring_pattern !== 'none') {
                // Create recurring events
                const recurringEvents = await createRecurringEvents(eventData, user.email);
                
                if (recurringEvents.length > 0) {
                    const { data: createdEvents, error } = await supabase
                        .from('marketing_campaigns')
                        .insert(recurringEvents)
                        .select();
                    
                    if (error) throw error;
                    
                    savedEventId = createdEvents[0].id;
                    showNotification(`Created ${createdEvents.length} recurring events`);
                    
                    // Save reminders for all recurring events if needed
                    if (eventReminders.length > 0) {
                        for (const event of createdEvents) {
                            await saveReminders(event.id);
                        }
                    }
                }
            } else {
                // Create single event
                const { data: newEvent, error } = await supabase
                    .from('marketing_campaigns')
                    .insert({
                        ...eventData,
                        created_by: user.email
                    })
                    .select()
                    .single();
            
            if (error) {
                // Check if it's an RLS error
                if (error.code === '42501' || error.message.includes('row-level security')) {
                    // Show detailed instructions
                    const instructions = document.createElement('div');
                    instructions.innerHTML = `
                        <h3 style="margin-bottom: 1rem;">Permission Error - Unable to Create Event</h3>
                        <p style="margin-bottom: 0.5rem;">This error occurs because Row Level Security (RLS) policies need to be updated in Supabase.</p>
                        <p style="margin-bottom: 1rem;"><strong>To fix this:</strong></p>
                        <ol style="margin-left: 1.5rem; margin-bottom: 1rem;">
                            <li>Go to your Supabase Dashboard</li>
                            <li>Navigate to the SQL Editor</li>
                            <li>Open the file: <code>/sql/fix-marketing-rls-instructions.md</code></li>
                            <li>Follow the instructions to run the SQL script</li>
                        </ol>
                        <p><em>This is a one-time setup that needs to be done by an administrator.</em></p>
                    `;
                    instructions.style.cssText = `
                        position: fixed;
                        top: 50%;
                        left: 50%;
                        transform: translate(-50%, -50%);
                        background: white;
                        color: #333;
                        padding: 2rem;
                        border-radius: 8px;
                        box-shadow: 0 4px 20px rgba(0,0,0,0.3);
                        z-index: 2000;
                        max-width: 500px;
                        border: 3px solid #ef4444;
                    `;
                    
                    const closeBtn = document.createElement('button');
                    closeBtn.textContent = 'Close';
                    closeBtn.style.cssText = `
                        background: #ef4444;
                        color: white;
                        border: none;
                        padding: 0.5rem 1.5rem;
                        border-radius: 4px;
                        cursor: pointer;
                        margin-top: 1rem;
                        font-size: 1rem;
                    `;
                    closeBtn.onclick = () => document.body.removeChild(instructions);
                    
                    instructions.appendChild(closeBtn);
                    document.body.appendChild(instructions);
                    
                    return;
                }
                throw error;
            }
            
            savedEventId = newEvent.id;
            showNotification('Event created successfully');
            }
        }
        
        // Save reminders if we have an event ID (for single events only)
        if (savedEventId && eventReminders.length > 0 && eventData.recurring_pattern === 'none') {
            await saveReminders(savedEventId);
        }
        
        // Reload events and refresh calendar
        await loadEvents();
        renderCalendar();
        closeEventModal();
        
    } catch (error) {
        handleError(error, 'Save event');
    }
}

// Create recurring events based on pattern
async function createRecurringEvents(eventData, userEmail) {
    const events = [];
    const startDate = new Date(eventData.start_date);
    const endDate = new Date(eventData.end_date);
    const duration = endDate - startDate;
    const recurringGroup = `${eventData.title}-${Date.now()}`; // Unique group identifier
    
    let currentDate = new Date(startDate);
    let occurrences = 0;
    const maxOccurrences = 52; // Limit to 1 year of events
    
    while (occurrences < maxOccurrences) {
        const eventStart = new Date(currentDate);
        const eventEnd = new Date(currentDate.getTime() + duration);
        
        // Stop if we're too far in the future (1 year max)
        if (eventStart > new Date(Date.now() + 365 * 24 * 60 * 60 * 1000)) {
            break;
        }
        
        events.push({
            ...eventData,
            start_date: eventStart.toISOString(),
            end_date: eventEnd.toISOString(),
            recurring_group: recurringGroup,
            created_by: userEmail
        });
        
        // Move to next occurrence based on pattern
        switch (eventData.recurring_pattern) {
            case 'daily':
                currentDate.setDate(currentDate.getDate() + 1);
                break;
            case 'weekly':
                currentDate.setDate(currentDate.getDate() + 7);
                break;
            case 'monthly':
                currentDate.setMonth(currentDate.getMonth() + 1);
                break;
            case 'yearly':
                currentDate.setFullYear(currentDate.getFullYear() + 1);
                break;
            default:
                return events; // No recurrence
        }
        
        occurrences++;
    }
    
    return events;
}

// Delete event from Supabase
async function deleteEvent() {
    console.log('deleteEvent called');
    
    // Robust user and permission checks
    const user = getCurrentUser?.();
    if (!user) {
        alert('Not signed in');
        return;
    }
    
    const isAllowed = hasPermission('events', 'delete');
    console.log('User role:', user.role, 'hasPermission:', isAllowed);
    
    if (!isAllowed) {
        alert('You do not have permission to delete events');
        return;
    }
    
    if (!selectedEvent?.id) {
        alert('No event selected');
        return;
    }
    
    console.log('selectedEvent:', selectedEvent);
    
    // Check if it's a holiday
    if (selectedEvent.id && selectedEvent.id.toString().startsWith('holiday-')) {
        alert('Holidays cannot be deleted from the calendar. Please use the holiday management interface.');
        return;
    }
    
    // Create delete options modal
    const deleteModal = document.createElement('div');
    deleteModal.className = 'modal active';
    deleteModal.innerHTML = `
        <div class="modal-content" style="max-width: 500px;">
            <div class="modal-header">
                <h2>Delete Event</h2>
                <button class="close-modal" onclick="this.closest('.modal').remove()">&times;</button>
            </div>
            <div class="modal-body">
                <p style="margin-bottom: 1.5rem;">Choose how you want to delete this event:</p>
                <div style="display: flex; flex-direction: column; gap: 1rem;">
                    <button class="btn btn-danger" style="width: 100%; text-align: left; padding: 1rem;" 
                            onclick="executeDelete('single')">
                        <strong>Delete this event only</strong><br>
                        <small style="opacity: 0.8;">Only this specific occurrence will be removed</small>
                    </button>
                    ${selectedEvent.recurring_group ? `
                        <button class="btn btn-danger" style="width: 100%; text-align: left; padding: 1rem;" 
                                onclick="executeDelete('future')">
                            <strong>Delete this and future events</strong><br>
                            <small style="opacity: 0.8;">Delete this occurrence and all future occurrences in the series</small>
                        </button>
                        <button class="btn btn-danger" style="width: 100%; text-align: left; padding: 1rem;" 
                                onclick="executeDelete('all')">
                            <strong>Delete all events in series</strong><br>
                            <small style="opacity: 0.8;">Delete all occurrences of this recurring event</small>
                        </button>
                    ` : ''}
                </div>
            </div>
            <div class="modal-footer">
                <button class="btn" onclick="this.closest('.modal').remove()">Cancel</button>
            </div>
        </div>
    `;
    
    document.body.appendChild(deleteModal);
    
    // Store reference to the event being deleted
    const eventToDelete = selectedEvent;
    
    // Helper to format date as YYYY-MM-DD for proper comparison
    const ymd = (d) => new Date(d).toISOString().slice(0, 10);
    
    // Make executeDelete available globally for the modal buttons
    window.executeDelete = async function(deleteType) {
        console.log('executeDelete called with type:', deleteType);
        console.log('Event to delete:', eventToDelete);
        
        // Disable all buttons in the modal to prevent double-clicks
        const deleteButtons = deleteModal.querySelectorAll('button');
        deleteButtons.forEach(btn => btn.disabled = true);
        
        try {
            deleteModal.remove(); // Close the delete options modal
            
            if (deleteType === 'single') {
                // Delete only this occurrence
                console.log('Deleting single event with id:', eventToDelete.id);
                const { data, error } = await supabase
                    .from('marketing_campaigns')
                    .delete()
                    .eq('id', eventToDelete.id)
                    .select();
                
                if (error) {
                    console.error('Delete error:', error);
                    throw error;
                }
                console.log('Delete result:', data);
                showNotification('Event deleted successfully');
                
            } else if (deleteType === 'future' && eventToDelete.recurring_group) {
                // Delete this and future occurrences - use YYYY-MM-DD format
                const eventDateStr = ymd(eventToDelete.start_date);
                console.log('Deleting future events from:', eventDateStr, 'with group:', eventToDelete.recurring_group);
                const { data, error } = await supabase
                    .from('marketing_campaigns')
                    .delete()
                    .eq('recurring_group', eventToDelete.recurring_group)
                    .gte('start_date', eventDateStr)
                    .select();
                
                if (error) {
                    console.error('Delete error:', error);
                    throw error;
                }
                console.log('Delete result:', data);
                showNotification('This and future events deleted successfully');
                
            } else if (deleteType === 'all' && eventToDelete.recurring_group) {
                // Delete all occurrences
                console.log('Deleting all events with group:', eventToDelete.recurring_group);
                const { data, error } = await supabase
                    .from('marketing_campaigns')
                    .delete()
                    .eq('recurring_group', eventToDelete.recurring_group)
                    .select();
                
                if (error) {
                    console.error('Delete error:', error);
                    throw error;
                }
                console.log('Delete result:', data);
                showNotification('All events in series deleted successfully');
            }
            
            await loadEvents();
            renderCalendar();
            closeDetailsModal();
            
        } catch (error) {
            console.error('Delete operation failed:', error);
            handleError(error, 'Delete event');
            
            // Re-enable buttons if error occurred
            deleteButtons.forEach(btn => btn.disabled = false);
        }
    };
}

// Setup event listeners
function setupEventListeners() {
    // Location filter
    document.getElementById('locationFilter').addEventListener('change', applyLocationFilter);
    
    // All day checkbox
    document.getElementById('allDay').addEventListener('change', function(e) {
        const startDate = document.getElementById('startDate');
        const endDate = document.getElementById('endDate');
        
        if (e.target.checked) {
            startDate.type = 'date';
            endDate.type = 'date';
        } else {
            startDate.type = 'datetime-local';
            endDate.type = 'datetime-local';
        }
    });
    
    // Check for hash navigation
    if (window.location.hash === '#new') {
        openCreateEvent();
    }
}

// Apply location filter
function applyLocationFilter() {
    const location = document.getElementById('locationFilter').value;
    sessionStorage.setItem('marketing_location_filter', location);
    renderCalendar();
}

// Get filtered events
function getFilteredEvents() {
    const location = document.getElementById('locationFilter').value;
    
    // Get type filters
    const typeFilters = {
        campaign: document.getElementById('filter-campaign')?.checked ?? true,
        special: document.getElementById('filter-special')?.checked ?? true,
        holiday: document.getElementById('filter-holiday')?.checked ?? true,
        promotion: document.getElementById('filter-promotion')?.checked ?? true,
        event: document.getElementById('filter-event')?.checked ?? true,
        internal: true // Always show internal events
    };
    
    console.log(`Filtering events for location: ${location}`);
    console.log(`Type filters:`, typeFilters);
    console.log(`Total events before filtering: ${events.length}`);
    
    let filtered = events;
    
    // Filter by location
    if (location !== 'all') {
        filtered = filtered.filter(event => 
            event.location === 'all' || event.location === location
        );
    }
    
    // Filter by type
    filtered = filtered.filter(event => {
        const eventType = event.event_type || 'internal';
        return typeFilters[eventType] === true;
    });
    
    console.log(`Events after filtering: ${filtered.length}`);
    return filtered;
}

// Render calendar based on current view
function renderCalendar() {
    const calendarView = document.getElementById('calendarView');
    
    switch (currentView) {
        case 'month':
            renderMonthView(calendarView);
            break;
        case 'week':
            renderWeekView(calendarView);
            break;
        case 'day':
            renderDayView(calendarView);
            break;
        case 'list':
            renderListView(calendarView);
            break;
    }
    
    updateDateDisplay();
}

// Render month view
function renderMonthView(container) {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const filteredEvents = getFilteredEvents();
    
    console.log(`Rendering month view for ${year}-${month + 1}`);
    console.log(`Filtered events to display: ${filteredEvents.length}`);
    
    let html = '<div class="calendar-grid">';
    
    // Day headers
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    days.forEach(day => {
        html += `<div class="calendar-header">${day}</div>`;
    });
    
    // Empty cells before first day
    for (let i = 0; i < firstDay; i++) {
        html += '<div class="calendar-day other-month"></div>';
    }
    
    // Days of month
    for (let day = 1; day <= daysInMonth; day++) {
        const date = new Date(year, month, day);
        const dateStr = date.toISOString().split('T')[0];
        const isToday = isDateToday(date);
        
        html += `<div class="calendar-day ${isToday ? 'today' : ''}" data-date="${dateStr}" onclick="handleDayClick(event, '${dateStr}')">
            <div class="day-number">${day}</div>`;
        
        // Add events for this day
        const dayEvents = filteredEvents.filter(event => {
            const eventStart = new Date(event.start_date).toISOString().split('T')[0];
            const eventEnd = new Date(event.end_date).toISOString().split('T')[0];
            return dateStr >= eventStart && dateStr <= eventEnd;
        });
        
        // Debug logging
        if (dayEvents.length > 0) {
            console.log(`Date ${dateStr} has ${dayEvents.length} events:`, dayEvents);
        }
        
        dayEvents.slice(0, 3).forEach(event => {
            // Ensure event_type is valid, default to 'holiday' if undefined
            const eventType = event.event_type || 'holiday';
            html += `<div class="calendar-event type-${eventType}" 
                        onclick="event.stopPropagation(); showEventDetails('${event.id}')"
                        title="${event.title}">
                        ${event.title}
                    </div>`;
        });
        
        if (dayEvents.length > 3) {
            html += `<div class="more-events" onclick="event.stopPropagation(); showDayEvents('${dateStr}', event)" title="Click to see all events">+${dayEvents.length - 3} more</div>`;
        }
        
        html += '</div>';
    }
    
    // Empty cells after last day
    const totalCells = firstDay + daysInMonth;
    const remainingCells = 42 - totalCells; // 6 weeks * 7 days
    for (let i = 0; i < remainingCells; i++) {
        html += '<div class="calendar-day other-month"></div>';
    }
    
    html += '</div>';
    container.innerHTML = html;
}

// Render week view
function renderWeekView(container) {
    const startOfWeek = new Date(currentDate);
    startOfWeek.setDate(currentDate.getDate() - currentDate.getDay());
    const filteredEvents = getFilteredEvents();
    
    let html = '<div class="week-list-view">';
    html += '<h3>Week of ' + startOfWeek.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) + '</h3>';
    
    // Get events for this week
    const weekEvents = [];
    for (let i = 0; i < 7; i++) {
        const date = new Date(startOfWeek);
        date.setDate(startOfWeek.getDate() + i);
        const dateStr = date.toISOString().split('T')[0];
        
        const dayEvents = filteredEvents.filter(event => {
            const eventStart = new Date(event.start_date).toISOString().split('T')[0];
            const eventEnd = new Date(event.end_date).toISOString().split('T')[0];
            return dateStr >= eventStart && dateStr <= eventEnd;
        });
        
        if (dayEvents.length > 0) {
            weekEvents.push({
                date: date,
                events: dayEvents
            });
        }
    }
    
    if (weekEvents.length === 0) {
        html += '<div class="empty-state"><i class="fas fa-calendar-times"></i><p>No events scheduled this week</p></div>';
    } else {
        weekEvents.forEach(day => {
            html += `<div class="week-day-section">
                <h4>${day.date.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</h4>
                <div class="week-events">`;
            
            day.events.forEach(event => {
                const eventType = MARKETING_CONFIG.EVENT_TYPES.find(t => t.value === event.event_type);
                html += `
                    <div class="week-event type-${event.event_type}" onclick="showEventDetails('${event.id}')">
                        <span class="event-time">${formatEventTime(event)}</span>
                        <span class="event-title">${event.title}</span>
                        <span class="event-location">${event.location}</span>
                    </div>`;
            });
            
            html += '</div></div>';
        });
    }
    
    html += '</div>';
    container.innerHTML = html;
}

// Render day view
function renderDayView(container) {
    const dateStr = currentDate.toISOString().split('T')[0];
    const filteredEvents = getFilteredEvents();
    
    // Get events for this specific day
    const dayEvents = filteredEvents.filter(event => {
        const eventStart = new Date(event.start_date).toISOString().split('T')[0];
        const eventEnd = new Date(event.end_date).toISOString().split('T')[0];
        return dateStr >= eventStart && dateStr <= eventEnd;
    }).sort((a, b) => {
        // Sort by time if not all-day events
        if (!a.all_day && !b.all_day) {
            return new Date(a.start_date) - new Date(b.start_date);
        }
        // All-day events first
        if (a.all_day && !b.all_day) return -1;
        if (!a.all_day && b.all_day) return 1;
        return 0;
    });
    
    let html = '<div class="day-view">';
    
    // Day header
    html += `
        <div class="day-view-header">
            <h3>${currentDate.toLocaleDateString('en-US', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
            })}</h3>
        </div>
    `;
    
    if (dayEvents.length === 0) {
        html += `
            <div class="empty-state">
                <i class="fas fa-calendar-times"></i>
                <p>No events scheduled for this day</p>
            </div>
        `;
    } else {
        html += '<div class="day-events-container">';
        
        // All-day events section
        const allDayEvents = dayEvents.filter(e => e.all_day);
        if (allDayEvents.length > 0) {
            html += '<div class="day-section">';
            html += '<h4 class="day-section-title">All Day</h4>';
            allDayEvents.forEach(event => {
                const eventType = MARKETING_CONFIG.EVENT_TYPES.find(t => t.value === event.event_type);
                html += `
                    <div class="day-event type-${event.event_type}" onclick="showEventDetails('${event.id}')">
                        <div class="day-event-content">
                            <i class="fas fa-circle" style="color: ${eventType?.color || '#6b7280'}; font-size: 0.75rem;"></i>
                            <span class="day-event-title">${event.title}</span>
                            <span class="day-event-location">${event.location === 'all' ? 'All Locations' : event.location}</span>
                        </div>
                    </div>
                `;
            });
            html += '</div>';
        }
        
        // Timed events section
        const timedEvents = dayEvents.filter(e => !e.all_day);
        if (timedEvents.length > 0) {
            html += '<div class="day-section">';
            html += '<h4 class="day-section-title">Scheduled</h4>';
            timedEvents.forEach(event => {
                const eventType = MARKETING_CONFIG.EVENT_TYPES.find(t => t.value === event.event_type);
                const startTime = new Date(event.start_date).toLocaleTimeString('en-US', { 
                    hour: 'numeric', 
                    minute: '2-digit' 
                });
                const endTime = new Date(event.end_date).toLocaleTimeString('en-US', { 
                    hour: 'numeric', 
                    minute: '2-digit' 
                });
                
                html += `
                    <div class="day-event type-${event.event_type}" onclick="showEventDetails('${event.id}')">
                        <div class="day-event-time">${startTime} - ${endTime}</div>
                        <div class="day-event-content">
                            <i class="fas fa-circle" style="color: ${eventType?.color || '#6b7280'}; font-size: 0.75rem;"></i>
                            <span class="day-event-title">${event.title}</span>
                            <span class="day-event-location">${event.location === 'all' ? 'All Locations' : event.location}</span>
                        </div>
                        ${event.description ? `<div class="day-event-description">${event.description}</div>` : ''}
                    </div>
                `;
            });
            html += '</div>';
        }
        
        html += '</div>';
    }
    
    html += '</div>';
    container.innerHTML = html;
}

// Render list view
function renderListView(container) {
    const filteredEvents = getFilteredEvents();
    const sortedEvents = [...filteredEvents].sort((a, b) => 
        new Date(a.start_date) - new Date(b.start_date)
    );
    
    if (sortedEvents.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-calendar-times"></i>
                <p>No events scheduled</p>
            </div>
        `;
        return;
    }
    
    let html = '<div class="list-view">';
    let currentMonth = null;
    
    sortedEvents.forEach(event => {
        const eventDate = new Date(event.start_date);
        const monthYear = eventDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        
        if (monthYear !== currentMonth) {
            currentMonth = monthYear;
            const monthId = monthYear.toLowerCase().replace(/\s+/g, '-');
            html += `<div class="list-date-header" id="month-${monthId}">${monthYear}</div>`;
        }
        
        const eventType = MARKETING_CONFIG.EVENT_TYPES.find(t => t.value === event.event_type);
        const location = MARKETING_CONFIG.LOCATIONS.find(l => l.value === event.location);
        
        html += `
            <div class="list-event" onclick="showEventDetails('${event.id}')">
                <div class="list-event-content">
                    <div class="list-event-title">
                        <i class="fas fa-circle" style="color: ${eventType?.color || '#6b7280'}; font-size: 0.75rem;"></i>
                        ${event.title}
                        ${event.status === 'active' ? '<span class="status-badge status-approved">Active</span>' : ''}
                    </div>
                    <div class="list-event-meta">
                        <span><i class="fas fa-calendar"></i> ${formatEventDate(event)}</span>
                        <span><i class="fas fa-map-marker-alt"></i> ${location?.label || 'All'}</span>
                        ${event.budget && hasRole(['management', 'admin']) ? `<span><i class="fas fa-dollar-sign"></i> $${event.budget.toLocaleString()}</span>` : ''}
                    </div>
                </div>
                <div class="list-event-actions">
                    ${hasPermission('events', 'edit', event.created_by) ? 
                        `<button class="btn btn-sm" onclick="editEventFromList(event, '${event.id}')">
                            <i class="fas fa-edit"></i>
                        </button>` : ''}
                </div>
            </div>
        `;
    });
    
    html += '</div>';
    container.innerHTML = html;
    
    // Apply permissions after rendering
    MarketingAuth.applyUIPermissions();
    
    // If list view and navigating to today, scroll to current month
    if (currentView === 'list') {
        setTimeout(() => {
            const today = new Date();
            const monthYear = today.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
            const monthId = monthYear.toLowerCase().replace(/\s+/g, '-');
            const monthElement = document.getElementById(`month-${monthId}`);
            if (monthElement) {
                monthElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
                // Add visual highlight
                monthElement.style.transition = 'all 0.3s';
                monthElement.style.backgroundColor = '#fee2e2';
                setTimeout(() => {
                    monthElement.style.backgroundColor = '';
                }, 2000);
            }
        }, 100);
    }
}

// Set calendar view
function setView(view) {
    currentView = view;
    
    // Update body class for list view sticky behavior
    if (view === 'list') {
        document.body.classList.add('list-view');
    } else {
        document.body.classList.remove('list-view');
    }
    
    // Update active button
    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.onclick && btn.onclick.toString().includes(view)) {
            btn.classList.add('active');
        }
    });
    
    renderCalendar();
}

// Navigate calendar
function navigateCalendar(direction) {
    switch (direction) {
        case 'prev':
            if (currentView === 'month') {
                currentDate.setMonth(currentDate.getMonth() - 1);
            } else if (currentView === 'week') {
                currentDate.setDate(currentDate.getDate() - 7);
            } else if (currentView === 'day') {
                currentDate.setDate(currentDate.getDate() - 1);
            }
            break;
        case 'next':
            if (currentView === 'month') {
                currentDate.setMonth(currentDate.getMonth() + 1);
            } else if (currentView === 'week') {
                currentDate.setDate(currentDate.getDate() + 7);
            } else if (currentView === 'day') {
                currentDate.setDate(currentDate.getDate() + 1);
            }
            break;
        case 'today':
            currentDate = new Date();
            // Special handling for list view
            if (currentView === 'list') {
                // Render will handle scrolling
            }
            break;
    }
    
    renderCalendar();
}

// Update date display
function updateDateDisplay() {
    const display = document.getElementById('currentMonth');
    
    if (currentView === 'month') {
        display.textContent = currentDate.toLocaleDateString('en-US', { 
            month: 'long', 
            year: 'numeric' 
        });
    } else if (currentView === 'week') {
        const startOfWeek = new Date(currentDate);
        startOfWeek.setDate(currentDate.getDate() - currentDate.getDay());
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        
        display.textContent = `${startOfWeek.toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric' 
        })} - ${endOfWeek.toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric',
            year: 'numeric'
        })}`;
    } else if (currentView === 'day') {
        display.textContent = currentDate.toLocaleDateString('en-US', { 
            weekday: 'short',
            month: 'short', 
            day: 'numeric',
            year: 'numeric'
        });
    } else {
        display.textContent = 'All Events';
    }
}

// Open create event modal
function openCreateEvent() {
    if (!hasPermission('events', 'create')) {
        alert('You do not have permission to create events');
        return;
    }
    
    document.getElementById('modalTitle').textContent = 'Create New Event';
    document.getElementById('eventForm').reset();
    document.getElementById('eventModal').classList.add('active');
    
    // Set default dates
    const now = new Date();
    const later = new Date(now.getTime() + 2 * 60 * 60 * 1000); // 2 hours later
    
    document.getElementById('startDate').value = formatDateTimeLocal(now);
    document.getElementById('endDate').value = formatDateTimeLocal(later);
    
    // Reset reminders
    eventReminders = [];
    displayReminders();
    
    // Request notification permission if needed
    requestNotificationPermission();
}

// Close event modal
function closeEventModal() {
    document.getElementById('eventModal').classList.remove('active');
    selectedEvent = null;
    eventReminders = [];
}

// Handle click on calendar day
function handleDayClick(clickEvent, dateStr) {
    // Check if the click target is the day itself (not an event or more button)
    if (clickEvent.target.classList.contains('calendar-event') || 
        clickEvent.target.classList.contains('more-events')) {
        return; // Let the event handler handle it
    }
    
    // Set the current date to the clicked date
    currentDate = new Date(dateStr + 'T12:00:00'); // Use noon to avoid timezone issues
    
    // Switch to day view
    currentView = 'day';
    
    // Update the view buttons
    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    const dayBtn = Array.from(document.querySelectorAll('.view-btn')).find(
        btn => btn.textContent === 'Day'
    );
    if (dayBtn) {
        dayBtn.classList.add('active');
    }
    
    // Render the day view
    renderCalendar();
}

// Show all events for a specific day
function showDayEvents(dateStr, clickEvent) {
    if (clickEvent) {
        clickEvent.stopPropagation();
    }
    
    const dayEvents = getFilteredEvents().filter(event => {
        const eventStart = new Date(event.start_date).toISOString().split('T')[0];
        const eventEnd = new Date(event.end_date).toISOString().split('T')[0];
        return dateStr >= eventStart && dateStr <= eventEnd;
    });
    
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.innerHTML = `
        <div class="modal-content" style="max-width: 600px;">
            <div class="modal-header">
                <h2>Events on ${new Date(dateStr).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</h2>
                <button class="close-modal" onclick="this.closest('.modal').remove()">&times;</button>
            </div>
            <div class="modal-body" style="max-height: 60vh; overflow-y: auto;">
                ${dayEvents.map(event => `
                    <div class="day-event-item" style="padding: 1rem; margin-bottom: 0.5rem; background: rgba(255,255,255,0.05); border-radius: 8px; cursor: pointer;" 
                         onclick="this.closest('.modal').remove(); showEventDetails('${event.id}')">
                        <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem;">
                            <i class="fas fa-circle" style="color: ${getEventTypeColor(event.event_type)}; font-size: 0.75rem;"></i>
                            <strong>${event.title}</strong>
                        </div>
                        <div style="font-size: 0.9rem; color: #999;">
                            ${formatEventTime(event)}
                            ${event.location ? ` • ${event.location}` : ''}
                        </div>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

// Get event type color
function getEventTypeColor(eventType) {
    const colors = {
        campaign: '#3b82f6',
        special: '#10b981',
        holiday: '#f59e0b',
        promotion: '#8b5cf6',
        event: '#ec4899',
        internal: '#6b7280'
    };
    return colors[eventType] || '#6b7280';
}

// Show event details
async function showEventDetails(eventId) {
    const event = events.find(e => e.id === eventId);
    if (!event) return;
    
    selectedEvent = event;
    
    const eventType = MARKETING_CONFIG.EVENT_TYPES.find(t => t.value === event.event_type);
    const location = MARKETING_CONFIG.LOCATIONS.find(l => l.value === event.location);
    
    // Load reminders for this event
    const user = getCurrentUser();
    let reminderHTML = '';
    try {
        const { data: reminders, error } = await supabase
            .from('marketing_reminders')
            .select('*')
            .eq('campaign_id', eventId)
            .eq('created_by', user.email);
        
        if (!error && reminders && reminders.length > 0) {
            const reminderList = reminders
                .sort((a, b) => a.reminder_minutes - b.reminder_minutes)
                .map(r => `<li>${getReminderLabel(r.reminder_minutes)}</li>`)
                .join('');
            reminderHTML = `
                <div class="detail-row">
                    <span class="detail-label">Reminders:</span>
                    <span class="detail-value">
                        <ul style="margin: 0; padding-left: 1.5rem;">
                            ${reminderList}
                        </ul>
                    </span>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading reminders for details:', error);
    }
    
    const content = `
        <div class="event-details">
            <div class="detail-row">
                <span class="detail-label">Type:</span>
                <span class="detail-value">
                    <i class="fas fa-circle" style="color: ${eventType?.color || '#6b7280'}; font-size: 0.75rem;"></i>
                    ${eventType?.label || event.event_type}
                </span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Date & Time:</span>
                <span class="detail-value">${formatEventDate(event)}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Location:</span>
                <span class="detail-value">${location?.label || 'All Locations'}</span>
            </div>
            ${event.description ? `
                <div class="detail-row">
                    <span class="detail-label">Description:</span>
                    <span class="detail-value">${event.description}</span>
                </div>
            ` : ''}
            ${event.budget && hasRole(['management', 'admin']) ? `
                <div class="detail-row">
                    <span class="detail-label">Budget:</span>
                    <span class="detail-value">$${event.budget.toLocaleString()}</span>
                </div>
            ` : ''}
            <div class="detail-row">
                <span class="detail-label">Created by:</span>
                <span class="detail-value">${event.created_by}</span>
            </div>
            <div class="detail-row">
                <span class="detail-label">Status:</span>
                <span class="detail-value">
                    <span class="status-badge status-${event.status === 'active' ? 'approved' : 'new'}">
                        ${event.status}
                    </span>
                </span>
            </div>
            ${reminderHTML}
        </div>
    `;
    
    document.getElementById('detailsTitle').textContent = event.title;
    document.getElementById('eventDetailsContent').innerHTML = content;
    document.getElementById('eventDetailsModal').classList.add('active');
    
    // Apply permissions
    MarketingAuth.applyUIPermissions();
}

// Close details modal
function closeDetailsModal() {
    document.getElementById('eventDetailsModal').classList.remove('active');
    selectedEvent = null;
}

// Edit event
async function editEvent() {
    if (!selectedEvent || !hasPermission('events', 'edit', selectedEvent.created_by)) {
        alert('You do not have permission to edit this event');
        return;
    }
    
    // Check if it's a holiday
    if (selectedEvent.id && selectedEvent.id.toString().startsWith('holiday-')) {
        alert('Holidays cannot be edited from the calendar. Please use the holiday management interface.');
        return;
    }
    
    // Store the event data before closing modal
    const eventToEdit = selectedEvent;
    
    closeDetailsModal();
    
    // Restore selectedEvent after modal closes
    selectedEvent = eventToEdit;
    
    // Populate form
    document.getElementById('modalTitle').textContent = 'Edit Event';
    document.getElementById('eventTitle').value = selectedEvent.title;
    document.getElementById('eventDescription').value = selectedEvent.description || '';
    document.getElementById('eventType').value = selectedEvent.event_type;
    document.getElementById('eventLocation').value = selectedEvent.location;
    document.getElementById('allDay').checked = selectedEvent.all_day;
    document.getElementById('recurringPattern').value = selectedEvent.recurring_pattern || 'none';
    
    if (hasRole(['management', 'admin'])) {
        document.getElementById('eventBudget').value = selectedEvent.budget || '';
    }
    
    // Set dates
    const startDate = new Date(selectedEvent.start_date);
    const endDate = new Date(selectedEvent.end_date);
    
    if (selectedEvent.all_day) {
        document.getElementById('startDate').type = 'date';
        document.getElementById('endDate').type = 'date';
        document.getElementById('startDate').value = startDate.toISOString().split('T')[0];
        document.getElementById('endDate').value = endDate.toISOString().split('T')[0];
    } else {
        document.getElementById('startDate').value = formatDateTimeLocal(startDate);
        document.getElementById('endDate').value = formatDateTimeLocal(endDate);
    }
    
    document.getElementById('eventModal').classList.add('active');
    
    // Load reminders for this event
    await loadEventReminders(selectedEvent.id);
}

// Edit event from list view
function editEventFromList(event, eventId) {
    event.stopPropagation();
    selectedEvent = events.find(e => e.id === eventId);
    editEvent();
}

// Helper functions
function isDateToday(date) {
    const today = new Date();
    return date.getDate() === today.getDate() &&
           date.getMonth() === today.getMonth() &&
           date.getFullYear() === today.getFullYear();
}


function formatDateTimeLocal(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    
    return `${year}-${month}-${day}T${hours}:${minutes}`;
}

function formatEventDate(event) {
    const start = new Date(event.start_date);
    const end = new Date(event.end_date);
    
    if (event.all_day) {
        if (start.toDateString() === end.toDateString()) {
            return start.toLocaleDateString('en-US', { 
                weekday: 'short', 
                month: 'short', 
                day: 'numeric' 
            });
        } else {
            return `${start.toLocaleDateString('en-US', { 
                month: 'short', 
                day: 'numeric' 
            })} - ${end.toLocaleDateString('en-US', { 
                month: 'short', 
                day: 'numeric' 
            })}`;
        }
    } else {
        return `${start.toLocaleDateString('en-US', { 
            month: 'short', 
            day: 'numeric' 
        })} ${start.toLocaleTimeString('en-US', { 
            hour: 'numeric', 
            minute: '2-digit' 
        })}`;
    }
}

function formatEventTime(event) {
    if (event.all_day) {
        return 'All Day';
    }
    const start = new Date(event.start_date);
    return start.toLocaleTimeString('en-US', { 
        hour: 'numeric', 
        minute: '2-digit' 
    });
}

function showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    
    const backgroundColor = type === 'error' ? '#ef4444' : 'var(--accent-green)';
    
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${backgroundColor};
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 4px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 1000;
        animation: slideIn 0.3s ease;
    `;
    
    document.body.appendChild(notification);
    
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            document.body.removeChild(notification);
        }, 300);
    }, 3000);
}

// Add animation styles
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOut {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
    
    .btn-sm {
        padding: 0.25rem 0.5rem;
        font-size: 0.875rem;
    }
    
    .more-events {
        font-size: 0.75rem;
        color: var(--text-secondary);
        margin-top: 0.25rem;
    }
    
    .text-muted {
        color: var(--text-muted);
        font-size: 0.875rem;
        font-style: italic;
    }
`;
document.head.appendChild(style);

// ============================================
// REMINDER FUNCTIONS
// ============================================

// Add a reminder to the current event
function addReminder() {
    const reminderSelect = document.getElementById('reminderSelect');
    const minutes = parseInt(reminderSelect.value);
    
    if (!minutes && minutes !== 0) return;
    
    // Check if reminder already exists
    if (eventReminders.find(r => r.reminder_minutes === minutes)) {
        showNotification('This reminder already exists');
        return;
    }
    
    // Add to reminders array
    eventReminders.push({
        reminder_minutes: minutes,
        reminder_type: 'browser'
    });
    
    // Reset select
    reminderSelect.value = '';
    
    // Update display
    displayReminders();
}

// Remove a reminder
function removeReminder(minutes) {
    eventReminders = eventReminders.filter(r => r.reminder_minutes !== minutes);
    displayReminders();
}

// Display reminders in the UI
function displayReminders() {
    const remindersList = document.getElementById('remindersList');
    
    if (eventReminders.length === 0) {
        remindersList.innerHTML = '<div class="text-muted">No reminders set</div>';
        return;
    }
    
    remindersList.innerHTML = eventReminders
        .sort((a, b) => a.reminder_minutes - b.reminder_minutes)
        .map(reminder => {
            const label = getReminderLabel(reminder.reminder_minutes);
            return `
                <div class="reminder-item">
                    <span class="reminder-text">
                        <i class="fas fa-bell"></i>
                        ${label}
                    </span>
                    <button class="reminder-remove" onclick="removeReminder(${reminder.reminder_minutes})">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
            `;
        }).join('');
}

// Get reminder label from minutes
function getReminderLabel(minutes) {
    if (minutes === 0) return 'At time of event';
    if (minutes < 60) return `${minutes} minutes before`;
    if (minutes < 1440) return `${minutes / 60} hour${minutes / 60 > 1 ? 's' : ''} before`;
    if (minutes < 10080) return `${minutes / 1440} day${minutes / 1440 > 1 ? 's' : ''} before`;
    return `${minutes / 10080} week${minutes / 10080 > 1 ? 's' : ''} before`;
}

// Save reminders to database
async function saveReminders(eventId) {
    const user = getCurrentUser();
    
    try {
        // First, delete existing reminders for this event
        if (selectedEvent) {
            const { error: deleteError } = await supabase
                .from('marketing_reminders')
                .delete()
                .eq('campaign_id', eventId)
                .eq('created_by', user.email);
            
            if (deleteError) throw deleteError;
        }
        
        // Insert new reminders
        if (eventReminders.length > 0) {
            const remindersToSave = eventReminders.map(r => ({
                campaign_id: eventId,
                reminder_minutes: r.reminder_minutes,
                reminder_type: r.reminder_type,
                created_by: user.email
            }));
            
            const { error: insertError } = await supabase
                .from('marketing_reminders')
                .insert(remindersToSave);
            
            if (insertError) throw insertError;
        }
        
    } catch (error) {
        console.error('Error saving reminders:', error);
        showNotification('Warning: Reminders could not be saved', 'error');
    }
}

// Load reminders for an event
async function loadEventReminders(eventId) {
    const user = getCurrentUser();
    
    try {
        const { data, error } = await supabase
            .from('marketing_reminders')
            .select('*')
            .eq('campaign_id', eventId)
            .eq('created_by', user.email);
        
        if (error) throw error;
        
        eventReminders = data || [];
        displayReminders();
        
    } catch (error) {
        console.error('Error loading reminders:', error);
        eventReminders = [];
        displayReminders();
    }
}

// Start checking for reminders
function startReminderCheck() {
    // Check every minute
    checkReminders();
    reminderCheckInterval = setInterval(checkReminders, 60000);
}

// Check for reminders that need to be shown
async function checkReminders() {
    const user = getCurrentUser();
    const now = new Date();
    
    try {
        // First check if reminders table exists by querying it directly
        const { data: reminderCheck, error: checkError } = await supabase
            .from('marketing_reminders')
            .select('id')
            .limit(1);
            
        if (checkError && checkError.message.includes('relation')) {
            console.log('Reminders table not yet created. Skipping reminder check.');
            return;
        }
        
        // Calculate reminder time window
        const checkTime = new Date(now.getTime() + 60000); // Next minute
        
        // Get reminders with campaign details
        const { data: reminders, error } = await supabase
            .from('marketing_reminders')
            .select(`
                *,
                campaign:marketing_campaigns!campaign_id(
                    id,
                    title,
                    start_date,
                    end_date,
                    description,
                    location,
                    event_type
                )
            `)
            .eq('created_by', user.email)
            .eq('is_sent', false);
        
        if (error) throw error;
        
        // Check each reminder to see if it's due
        const dueReminders = reminders?.filter(reminder => {
            if (!reminder.campaign) return false;
            const eventStart = new Date(reminder.campaign.start_date);
            const reminderTime = new Date(eventStart.getTime() - (reminder.reminder_minutes * 60000));
            return reminderTime >= now && reminderTime <= checkTime;
        }) || [];
        
        // Show notifications for due reminders
        dueReminders.forEach(reminder => {
            showReminderNotification(reminder);
            markReminderSent(reminder.id);
        });
        
    } catch (error) {
        console.error('Error checking reminders:', error);
    }
}

// Show a reminder notification
function showReminderNotification(reminder) {
    const container = document.getElementById('reminderNotifications');
    const isUrgent = reminder.reminder_minutes <= 60;
    const campaign = reminder.campaign;
    
    if (!campaign) return;
    
    const notification = document.createElement('div');
    notification.className = `reminder-notification ${isUrgent ? 'urgent' : ''}`;
    notification.innerHTML = `
        <div class="reminder-notification-header">
            <div class="reminder-notification-title">${campaign.title}</div>
            <button class="reminder-notification-close" onclick="this.parentElement.parentElement.remove()">
                &times;
            </button>
        </div>
        <div class="reminder-notification-body">
            ${campaign.description || 'No description'}
        </div>
        <div class="reminder-notification-meta">
            <span><i class="fas fa-clock"></i> ${formatEventTime({ 
                start_date: campaign.start_date, 
                all_day: false 
            })}</span>
            <span><i class="fas fa-map-marker-alt"></i> ${campaign.location}</span>
        </div>
    `;
    
    container.appendChild(notification);
    
    // Auto-remove after 30 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 30000);
    
    // Also show browser notification if permission granted
    if ('Notification' in window && Notification.permission === 'granted' && campaign) {
        const reminderLabel = reminder.reminder_minutes === 0 ? 'Starting now' :
                            reminder.reminder_minutes === 15 ? '15 minutes' :
                            reminder.reminder_minutes === 30 ? '30 minutes' :
                            reminder.reminder_minutes === 60 ? '1 hour' :
                            reminder.reminder_minutes === 120 ? '2 hours' :
                            reminder.reminder_minutes === 1440 ? '1 day' :
                            reminder.reminder_minutes === 2880 ? '2 days' :
                            reminder.reminder_minutes === 10080 ? '1 week' :
                            `${reminder.reminder_minutes} minutes`;
                            
        new Notification(campaign.title, {
            body: `${reminderLabel} before event - ${formatEventTime({ 
                start_date: campaign.start_date, 
                all_day: false 
            })}`,
            icon: '/favicon.ico',
            tag: `reminder-${reminder.id}`
        });
    }
}

// Mark reminder as sent
async function markReminderSent(reminderId) {
    try {
        const { error } = await supabase
            .from('marketing_reminders')
            .update({ 
                is_sent: true, 
                sent_at: new Date().toISOString() 
            })
            .eq('id', reminderId);
        
        if (error) throw error;
        
    } catch (error) {
        console.error('Error marking reminder as sent:', error);
    }
}

// Request notification permission
function requestNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission().then(permission => {
            if (permission === 'granted') {
                showNotification('Browser notifications enabled for reminders');
            }
        });
    }
}

// Clean up on page unload
window.addEventListener('beforeunload', () => {
    if (reminderCheckInterval) {
        clearInterval(reminderCheckInterval);
    }
});