// PATIENT CALENDAR PROOF OF CONCEPT - TEST ONLY
// This is completely isolated from production systems
// No database connections - using mock data only

// Mock data for testing
const mockPatients = {
    'test-patient-1': {
        id: 'test-patient-1',
        name: 'John Doe',
        events: [
            {
                id: '1',
                type: 'appointment',
                title: 'Chiropractic Adjustment',
                date: '2025-09-10',
                time: '10:00',
                notes: 'Regular adjustment with Dr. Smith'
            },
            {
                id: '2',
                type: 'lab',
                title: 'Blood Work Results Due',
                date: '2025-09-15',
                time: null,
                notes: 'CBC, Metabolic Panel'
            },
            {
                id: '3',
                type: 'medication',
                title: 'BPC-157 Injection',
                date: '2025-09-08',
                time: '08:00',
                notes: 'Weekly injection, 0.35mL'
            },
            {
                id: '4',
                type: 'medication',
                title: 'BPC-157 Injection',
                date: '2025-09-15',
                time: '08:00',
                notes: 'Weekly injection, 0.35mL'
            },
            {
                id: '5',
                type: 'medication',
                title: 'BPC-157 Injection',
                date: '2025-09-22',
                time: '08:00',
                notes: 'Weekly injection, 0.35mL'
            }
        ]
    },
    'test-patient-2': {
        id: 'test-patient-2',
        name: 'Jane Smith',
        events: [
            {
                id: '6',
                type: 'appointment',
                title: 'Massage Therapy',
                date: '2025-09-12',
                time: '14:00',
                notes: 'Deep tissue massage'
            },
            {
                id: '7',
                type: 'followup',
                title: 'Check-in Call',
                date: '2025-09-20',
                time: '11:00',
                notes: 'Follow up on treatment progress'
            }
        ]
    },
    'test-patient-3': {
        id: 'test-patient-3',
        name: 'Bob Johnson',
        events: [
            {
                id: '8',
                type: 'appointment',
                title: 'IV Therapy',
                date: '2025-09-11',
                time: '09:00',
                notes: 'Myers Cocktail'
            },
            {
                id: '9',
                type: 'lab',
                title: 'Lab Draw Appointment',
                date: '2025-09-09',
                time: '07:30',
                notes: 'Fasting required'
            }
        ]
    }
};

// Global variables
let currentPatient = null;
let currentDate = new Date();
let currentView = 'calendar'; // or 'list'

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    console.log('Patient Calendar POC Initialized - TEST MODE');
    updateMonthDisplay();
});

// Load patient calendar
function loadPatientCalendar() {
    const patientId = document.getElementById('poc-patient-select').value;
    
    if (!patientId) {
        document.getElementById('poc-calendar-section').style.display = 'none';
        return;
    }
    
    currentPatient = mockPatients[patientId];
    document.getElementById('poc-calendar-section').style.display = 'block';
    
    if (currentView === 'calendar') {
        renderCalendarView();
    } else {
        renderListView();
    }
}

// Toggle between calendar and list view
function toggleView() {
    currentView = currentView === 'calendar' ? 'list' : 'calendar';
    const btn = document.querySelector('.poc-calendar-controls button');
    
    if (currentView === 'list') {
        btn.innerHTML = '<i class="fas fa-calendar"></i> Calendar View';
        document.getElementById('poc-calendar-view').style.display = 'none';
        document.getElementById('poc-list-view').style.display = 'block';
        renderListView();
    } else {
        btn.innerHTML = '<i class="fas fa-list"></i> List View';
        document.getElementById('poc-calendar-view').style.display = 'block';
        document.getElementById('poc-list-view').style.display = 'none';
        renderCalendarView();
    }
}

// Calendar navigation
function previousMonth() {
    currentDate.setMonth(currentDate.getMonth() - 1);
    updateMonthDisplay();
    renderCalendarView();
}

function nextMonth() {
    currentDate.setMonth(currentDate.getMonth() + 1);
    updateMonthDisplay();
    renderCalendarView();
}

function updateMonthDisplay() {
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                       'July', 'August', 'September', 'October', 'November', 'December'];
    const monthDisplay = document.getElementById('poc-current-month');
    if (monthDisplay) {
        monthDisplay.textContent = `${monthNames[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
    }
}

// Render calendar view
function renderCalendarView() {
    if (!currentPatient) return;
    
    const calendarEl = document.getElementById('poc-calendar-view');
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    // Calculate first day and number of days
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    // Clear calendar
    calendarEl.innerHTML = '';
    
    // Add day headers
    const dayHeaders = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    dayHeaders.forEach(day => {
        const headerEl = document.createElement('div');
        headerEl.className = 'poc-calendar-day-header';
        headerEl.textContent = day;
        calendarEl.appendChild(headerEl);
    });
    
    // Add empty cells before first day
    for (let i = 0; i < startingDayOfWeek; i++) {
        const emptyCell = document.createElement('div');
        emptyCell.className = 'poc-calendar-cell poc-calendar-cell-other-month';
        calendarEl.appendChild(emptyCell);
    }
    
    // Add days of month
    const today = new Date();
    for (let day = 1; day <= daysInMonth; day++) {
        const cellEl = document.createElement('div');
        cellEl.className = 'poc-calendar-cell';
        
        // Check if today
        if (year === today.getFullYear() && 
            month === today.getMonth() && 
            day === today.getDate()) {
            cellEl.className += ' poc-calendar-cell-today';
        }
        
        // Add date
        const dateEl = document.createElement('div');
        dateEl.className = 'poc-calendar-date';
        dateEl.textContent = day;
        cellEl.appendChild(dateEl);
        
        // Add events for this day
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const dayEvents = currentPatient.events.filter(e => e.date === dateStr);
        
        if (dayEvents.length > 0) {
            const eventsEl = document.createElement('div');
            eventsEl.className = 'poc-calendar-events';
            
            dayEvents.forEach((event, index) => {
                if (index < 3) { // Show max 3 events
                    const eventEl = document.createElement('div');
                    eventEl.className = `poc-event poc-event-${event.type}`;
                    eventEl.textContent = event.time ? `${event.time} - ${event.title}` : event.title;
                    eventEl.title = event.notes || event.title;
                    eventEl.onclick = () => showEventDetails(event);
                    eventsEl.appendChild(eventEl);
                }
            });
            
            if (dayEvents.length > 3) {
                const moreEl = document.createElement('div');
                moreEl.className = 'poc-event';
                moreEl.style.color = '#718096';
                moreEl.textContent = `+${dayEvents.length - 3} more`;
                eventsEl.appendChild(moreEl);
            }
            
            cellEl.appendChild(eventsEl);
        }
        
        calendarEl.appendChild(cellEl);
    }
}

// Render list view
function renderListView() {
    if (!currentPatient) return;
    
    const listEl = document.getElementById('poc-list-view');
    
    // Sort events by date
    const sortedEvents = [...currentPatient.events].sort((a, b) => {
        return new Date(a.date) - new Date(b.date);
    });
    
    // Group by date
    const eventsByDate = {};
    sortedEvents.forEach(event => {
        if (!eventsByDate[event.date]) {
            eventsByDate[event.date] = [];
        }
        eventsByDate[event.date].push(event);
    });
    
    // Render list
    listEl.innerHTML = '<h3 style="margin-bottom: 20px;">Upcoming Events</h3>';
    
    Object.entries(eventsByDate).forEach(([date, events]) => {
        const dateObj = new Date(date + 'T00:00:00');
        const dateStr = dateObj.toLocaleDateString('en-US', { 
            weekday: 'short', 
            month: 'short', 
            day: 'numeric' 
        });
        
        events.forEach(event => {
            const itemEl = document.createElement('div');
            itemEl.className = 'poc-list-item';
            itemEl.innerHTML = `
                <div class="poc-list-date">${dateStr}</div>
                <div class="poc-list-time">${event.time || 'All day'}</div>
                <div class="poc-list-event">
                    <strong>${event.title}</strong>
                    <span class="poc-list-type poc-event-${event.type}" style="margin-left: 10px;">
                        ${event.type}
                    </span>
                    ${event.notes ? `<div style="color: #718096; margin-top: 4px;">${event.notes}</div>` : ''}
                </div>
            `;
            itemEl.onclick = () => showEventDetails(event);
            listEl.appendChild(itemEl);
        });
    });
}

// Show event details
function showEventDetails(event) {
    alert(`Event Details:\n\nTitle: ${event.title}\nType: ${event.type}\nDate: ${event.date}\nTime: ${event.time || 'All day'}\nNotes: ${event.notes || 'No notes'}\n\n(In production, this would open an edit modal)`);
}

// Add event modal
function showAddEventModal() {
    document.getElementById('poc-modal').style.display = 'block';
    document.getElementById('poc-event-form').reset();
    
    // Set default date to today
    const today = new Date().toISOString().split('T')[0];
    document.querySelector('input[name="date"]').value = today;
}

function closeModal() {
    document.getElementById('poc-modal').style.display = 'none';
}

// Handle form submission
document.getElementById('poc-event-form').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const newEvent = {
        id: Date.now().toString(),
        type: formData.get('eventType'),
        title: formData.get('title'),
        date: formData.get('date'),
        time: formData.get('time') || null,
        notes: formData.get('notes')
    };
    
    // Add to current patient's events
    currentPatient.events.push(newEvent);
    
    // Re-render view
    if (currentView === 'calendar') {
        renderCalendarView();
    } else {
        renderListView();
    }
    
    closeModal();
    
    alert(`Event added successfully!\n\n(In production, this would save to the database)`);
});

// Close modal on outside click
window.onclick = function(event) {
    const modal = document.getElementById('poc-modal');
    if (event.target === modal) {
        closeModal();
    }
};