// Calendar Module JavaScript - PRODUCTION VERSION
// Version: 1.0.0

let currentView = 'month';
let currentDate = new Date();
let events = [];
let selectedEvent = null;
let supabase = null;

// Initialize calendar
document.addEventListener('DOMContentLoaded', async function() {
    await initializeCalendar();
    setupEventListeners();
    applyLocationFilter();
});

// Initialize calendar with Supabase
async function initializeCalendar() {
    try {
        // Initialize Supabase
        supabase = await initializeSupabase();
        
        // Load user info
        const user = getCurrentUser();
        document.querySelector('.username-display').textContent = user.name;
        document.querySelector('.role-badge').textContent = user.role;
        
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
    try {
        const { data, error } = await supabase
            .from('marketing_campaigns')
            .select('*')
            .order('start_date', { ascending: true });
        
        if (error) throw error;
        
        events = data || [];
        console.log(`Loaded ${events.length} events from database`);
        
    } catch (error) {
        console.error('Error loading events:', error);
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
        if (selectedEvent) {
            // Update existing event
            const { error } = await supabase
                .from('marketing_campaigns')
                .update({
                    ...eventData,
                    updated_at: new Date().toISOString()
                })
                .eq('id', selectedEvent.id);
            
            if (error) throw error;
            
            showNotification('Event updated successfully');
        } else {
            // Create new event
            const { error } = await supabase
                .from('marketing_campaigns')
                .insert({
                    ...eventData,
                    created_by: user.email
                });
            
            if (error) throw error;
            
            showNotification('Event created successfully');
        }
        
        // Reload events and refresh calendar
        await loadEvents();
        renderCalendar();
        closeEventModal();
        
    } catch (error) {
        handleError(error, 'Save event');
    }
}

// Delete event from Supabase
async function deleteEvent() {
    if (!selectedEvent || !hasPermission('events', 'delete')) {
        alert('You do not have permission to delete events');
        return;
    }
    
    if (confirm('Are you sure you want to delete this event?')) {
        try {
            const { error } = await supabase
                .from('marketing_campaigns')
                .delete()
                .eq('id', selectedEvent.id);
            
            if (error) throw error;
            
            showNotification('Event deleted successfully');
            await loadEvents();
            renderCalendar();
            closeDetailsModal();
            
        } catch (error) {
            handleError(error, 'Delete event');
        }
    }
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
    
    if (location === 'all') {
        return events;
    }
    
    return events.filter(event => 
        event.location === 'all' || event.location === location
    );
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
        
        html += `<div class="calendar-day ${isToday ? 'today' : ''}" data-date="${dateStr}">
            <div class="day-number">${day}</div>`;
        
        // Add events for this day
        const dayEvents = filteredEvents.filter(event => {
            const eventStart = new Date(event.start_date).toISOString().split('T')[0];
            const eventEnd = new Date(event.end_date).toISOString().split('T')[0];
            return dateStr >= eventStart && dateStr <= eventEnd;
        });
        
        dayEvents.slice(0, 3).forEach(event => {
            html += `<div class="calendar-event type-${event.event_type}" 
                        onclick="showEventDetails('${event.id}')"
                        title="${event.title}">
                        ${event.title}
                    </div>`;
        });
        
        if (dayEvents.length > 3) {
            html += `<div class="more-events">+${dayEvents.length - 3} more</div>`;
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
            html += `<div class="list-date-header">${monthYear}</div>`;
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
}

// Set calendar view
function setView(view) {
    currentView = view;
    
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
            }
            break;
        case 'next':
            if (currentView === 'month') {
                currentDate.setMonth(currentDate.getMonth() + 1);
            } else if (currentView === 'week') {
                currentDate.setDate(currentDate.getDate() + 7);
            }
            break;
        case 'today':
            currentDate = new Date();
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
}

// Close event modal
function closeEventModal() {
    document.getElementById('eventModal').classList.remove('active');
    selectedEvent = null;
}

// Show event details
async function showEventDetails(eventId) {
    const event = events.find(e => e.id === eventId);
    if (!event) return;
    
    selectedEvent = event;
    
    const eventType = MARKETING_CONFIG.EVENT_TYPES.find(t => t.value === event.event_type);
    const location = MARKETING_CONFIG.LOCATIONS.find(l => l.value === event.location);
    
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
function editEvent() {
    if (!selectedEvent || !hasPermission('events', 'edit', selectedEvent.created_by)) {
        alert('You do not have permission to edit this event');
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

function showNotification(message) {
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: var(--accent-green);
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
`;
document.head.appendChild(style);