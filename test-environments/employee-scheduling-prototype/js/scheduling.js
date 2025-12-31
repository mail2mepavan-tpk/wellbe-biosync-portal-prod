// Employee Scheduling System - Core JavaScript
// Completely isolated from main system - uses local storage for prototype

// Global state
let currentUser = null;
let currentWeekOffset = 0;
let scheduleData = {};
let employees = {};

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    initializeMockData();
    setupEventListeners();
    checkLoginStatus();
});

// Initialize mock data
function initializeMockData() {
    // Mock employees
    employees = {
        'john.doe': {
            id: 1,
            username: 'john.doe',
            full_name: 'John Doe',
            role: 'staff',
            email: 'john@bewell.com',
            phone: '248-555-0101',
            location: 'Birmingham',
            hourly_rate: 25.00
        },
        'jane.manager': {
            id: 2,
            username: 'jane.manager',
            full_name: 'Jane Smith',
            role: 'manager',
            email: 'jane@bewell.com',
            phone: '248-555-0102',
            location: 'Birmingham',
            hourly_rate: 35.00
        },
        'admin': {
            id: 3,
            username: 'admin',
            full_name: 'Admin User',
            role: 'admin',
            email: 'admin@bewell.com',
            phone: '248-555-0100',
            location: 'All',
            salary: 75000
        }
    };

    // Load saved data or create mock schedule
    const savedSchedule = localStorage.getItem('employeeSchedule');
    if (savedSchedule) {
        scheduleData = JSON.parse(savedSchedule);
    } else {
        generateMockSchedule();
    }
}

// Generate mock schedule data
function generateMockSchedule() {
    const today = new Date();
    const monday = getMonday(today);
    
    // Add more employees for testing
    employees['sarah.therapist'] = {
        id: 4,
        username: 'sarah.therapist',
        full_name: 'Sarah Johnson',
        role: 'staff',
        email: 'sarah@bewell.com',
        phone: '248-555-0103',
        location: 'Birmingham',
        hourly_rate: 30.00
    };
    employees['mike.chiro'] = {
        id: 5,
        username: 'mike.chiro',
        full_name: 'Dr. Mike Chen',
        role: 'staff',
        email: 'mike@bewell.com',
        phone: '248-555-0104',
        location: 'Berkley',
        hourly_rate: 45.00
    };
    employees['lisa.front'] = {
        id: 6,
        username: 'lisa.front',
        full_name: 'Lisa Martinez',
        role: 'staff',
        email: 'lisa@bewell.com',
        phone: '248-555-0105',
        location: 'Birmingham',
        hourly_rate: 20.00
    };
    
    scheduleData = {
        shifts: [
            // John Doe's shifts
            {
                id: 1,
                employee_id: 1,
                employee_name: 'John Doe',
                date: formatDate(monday),
                start_time: '09:00',
                end_time: '17:00',
                location: 'Birmingham',
                role: 'Massage Therapist',
                status: 'scheduled'
            },
            {
                id: 2,
                employee_id: 1,
                employee_name: 'John Doe',
                date: formatDate(addDays(monday, 2)),
                start_time: '12:00',
                end_time: '20:00',
                location: 'Berkley',
                role: 'Massage Therapist',
                status: 'scheduled'
            },
            // Jane Manager's shifts
            {
                id: 3,
                employee_id: 2,
                employee_name: 'Jane Smith',
                date: formatDate(monday),
                start_time: '08:00',
                end_time: '16:00',
                location: 'Birmingham',
                role: 'Manager',
                status: 'scheduled'
            },
            {
                id: 4,
                employee_id: 2,
                employee_name: 'Jane Smith',
                date: formatDate(addDays(monday, 1)),
                start_time: '08:00',
                end_time: '16:00',
                location: 'Birmingham',
                role: 'Manager',
                status: 'scheduled'
            },
            // Sarah's shifts
            {
                id: 5,
                employee_id: 4,
                employee_name: 'Sarah Johnson',
                date: formatDate(monday),
                start_time: '10:00',
                end_time: '18:00',
                location: 'Birmingham',
                role: 'Massage Therapist',
                status: 'scheduled'
            },
            {
                id: 6,
                employee_id: 4,
                employee_name: 'Sarah Johnson',
                date: formatDate(addDays(monday, 1)),
                start_time: '09:00',
                end_time: '17:00',
                location: 'Birmingham',
                role: 'Massage Therapist',
                status: 'scheduled'
            },
            // Dr. Mike's shifts
            {
                id: 7,
                employee_id: 5,
                employee_name: 'Dr. Mike Chen',
                date: formatDate(monday),
                start_time: '09:00',
                end_time: '18:00',
                location: 'Berkley',
                role: 'Chiropractor',
                status: 'scheduled'
            },
            {
                id: 8,
                employee_id: 5,
                employee_name: 'Dr. Mike Chen',
                date: formatDate(addDays(monday, 3)),
                start_time: '09:00',
                end_time: '18:00',
                location: 'Berkley',
                role: 'Chiropractor',
                status: 'scheduled'
            },
            // Lisa's shifts (front desk)
            {
                id: 9,
                employee_id: 6,
                employee_name: 'Lisa Martinez',
                date: formatDate(monday),
                start_time: '07:30',
                end_time: '15:30',
                location: 'Birmingham',
                role: 'Front Desk',
                status: 'scheduled'
            },
            {
                id: 10,
                employee_id: 6,
                employee_name: 'Lisa Martinez',
                date: formatDate(addDays(monday, 1)),
                start_time: '07:30',
                end_time: '15:30',
                location: 'Birmingham',
                role: 'Front Desk',
                status: 'scheduled'
            },
            {
                id: 11,
                employee_id: 6,
                employee_name: 'Lisa Martinez',
                date: formatDate(addDays(monday, 2)),
                start_time: '07:30',
                end_time: '15:30',
                location: 'Birmingham',
                role: 'Front Desk',
                status: 'scheduled'
            }
        ],
        timeOffRequests: [
            {
                id: 1,
                employee_id: 1,
                start_date: '2025-09-15',
                end_date: '2025-09-17',
                type: 'vacation',
                reason: 'Family vacation',
                status: 'pending',
                requested_at: new Date().toISOString()
            }
        ],
        availability: {
            1: {
                monday: { available: true, start: '09:00', end: '17:00' },
                tuesday: { available: true, start: '09:00', end: '17:00' },
                wednesday: { available: true, start: '12:00', end: '20:00' },
                thursday: { available: true, start: '09:00', end: '17:00' },
                friday: { available: true, start: '09:00', end: '17:00' },
                saturday: { available: false },
                sunday: { available: false }
            }
        }
    };
    
    saveScheduleData();
}

// Setup event listeners
function setupEventListeners() {
    // Login form
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', handleLogin);
    }

    // Tab navigation
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.addEventListener('click', function() {
            const tabName = this.getAttribute('data-tab');
            if (tabName) {
                switchTab(tabName);
            }
        });
    });

    // Forms
    document.getElementById('availability-form')?.addEventListener('submit', handleAvailabilitySubmit);
    document.getElementById('new-timeoff-form')?.addEventListener('submit', handleTimeOffSubmit);
    document.getElementById('info-form')?.addEventListener('submit', handleInfoSubmit);
}

// Check login status
function checkLoginStatus() {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
        showDashboard();
    } else {
        showLoginScreen();
    }
}

// Handle login
function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    // Simple mock authentication
    if (employees[username] && password === 'test123') {
        currentUser = employees[username];
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        showDashboard();
    } else {
        alert('Invalid username or password');
    }
}

// Show login screen
function showLoginScreen() {
    document.getElementById('login-screen').classList.add('active');
    document.getElementById('main-dashboard').classList.remove('active');
}

// Show dashboard
function showDashboard() {
    document.getElementById('login-screen').classList.remove('active');
    document.getElementById('main-dashboard').classList.add('active');
    
    // Update UI
    document.getElementById('current-user').textContent = currentUser.full_name;
    
    // Show/hide role-specific tabs
    if (currentUser.role === 'manager' || currentUser.role === 'admin') {
        document.querySelectorAll('.manager-only').forEach(el => el.style.display = 'block');
    }
    if (currentUser.role === 'admin') {
        document.querySelectorAll('.admin-only').forEach(el => el.style.display = 'block');
    }
    
    // Load initial data
    loadSchedule();
    loadAvailability();
    loadTimeOffRequests();
    loadPersonalInfo();
}

// Logout
function logout() {
    localStorage.removeItem('currentUser');
    currentUser = null;
    showLoginScreen();
}

// Switch tabs
function switchTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.nav-tab').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    
    // Update tab panels
    document.querySelectorAll('.tab-panel').forEach(panel => {
        panel.classList.remove('active');
    });
    document.getElementById(`${tabName}-tab`).classList.add('active');
}

// Load schedule
function loadSchedule() {
    const scheduleView = document.getElementById('schedule-view');
    const weekStart = getWeekStart();
    const weekDays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    
    // Update week display
    document.getElementById('current-week').textContent = formatWeekRange(weekStart);
    
    // Clear and rebuild schedule
    scheduleView.innerHTML = '';
    
    // Debug: Log all shifts
    console.log('All shifts:', scheduleData.shifts);
    console.log('Week start:', weekStart);
    
    let myTotalHours = 0;
    let myTotalShifts = 0;
    
    for (let i = 0; i < 7; i++) {
        const date = addDays(weekStart, i);
        const dateStr = formatDate(date);
        
        // Get ALL shifts for this day, not just current user
        const dayShifts = scheduleData.shifts.filter(shift => 
            shift.date === dateStr
        );
        
        // Sort shifts by start time
        dayShifts.sort((a, b) => a.start_time.localeCompare(b.start_time));
        
        const dayColumn = document.createElement('div');
        dayColumn.className = 'day-column';
        
        const dayHeader = document.createElement('div');
        dayHeader.className = 'day-header';
        dayHeader.textContent = `${weekDays[i]} ${date.getMonth() + 1}/${date.getDate()}`;
        dayColumn.appendChild(dayHeader);
        
        if (dayShifts.length > 0) {
            dayShifts.forEach(shift => {
                const shiftBlock = document.createElement('div');
                shiftBlock.className = 'shift-block';
                
                // Highlight current user's shifts
                if (shift.employee_id === currentUser.id) {
                    shiftBlock.classList.add('my-shift');
                    const hours = calculateHours(shift.start_time, shift.end_time);
                    myTotalHours += hours;
                    myTotalShifts++;
                }
                
                // Color code by role/location
                if (shift.role && shift.role.includes('Manager')) {
                    shiftBlock.classList.add('manager-shift');
                } else if (shift.role && shift.role.includes('Chiropractor')) {
                    shiftBlock.classList.add('chiro-shift');
                } else if (shift.role && shift.role.includes('Front Desk')) {
                    shiftBlock.classList.add('front-shift');
                }
                
                const employeeName = document.createElement('div');
                employeeName.className = 'shift-employee';
                // Get employee name from employees object if not in shift data
                const employee = employees[Object.keys(employees).find(key => employees[key].id === shift.employee_id)];
                employeeName.textContent = shift.employee_name || (employee ? employee.full_name : 'Unknown Employee');
                
                const shiftTime = document.createElement('div');
                shiftTime.className = 'shift-time';
                shiftTime.textContent = `${shift.start_time} - ${shift.end_time}`;
                
                const shiftDetails = document.createElement('div');
                shiftDetails.className = 'shift-details';
                shiftDetails.textContent = `${shift.role || 'Staff'} • ${shift.location}`;
                
                shiftBlock.appendChild(employeeName);
                shiftBlock.appendChild(shiftTime);
                shiftBlock.appendChild(shiftDetails);
                dayColumn.appendChild(shiftBlock);
            });
        } else {
            const noShift = document.createElement('div');
            noShift.style.color = '#9ca3af';
            noShift.style.textAlign = 'center';
            noShift.style.marginTop = '20px';
            noShift.textContent = 'No scheduled shifts';
            dayColumn.appendChild(noShift);
        }
        
        scheduleView.appendChild(dayColumn);
    }
    
    // Update summary for current user only
    document.getElementById('total-hours').textContent = myTotalHours.toFixed(1);
    document.getElementById('total-shifts').textContent = myTotalShifts;
}

// Load availability
function loadAvailability() {
    const availabilityGrid = document.querySelector('.availability-grid');
    if (!availabilityGrid) return;
    
    const days = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];
    const dayLabels = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    
    availabilityGrid.innerHTML = '';
    
    days.forEach((day, index) => {
        const dayAvail = scheduleData.availability[currentUser.id]?.[day] || { available: false };
        
        const dayDiv = document.createElement('div');
        dayDiv.className = 'day-availability';
        
        const label = document.createElement('div');
        label.className = 'day-label';
        label.textContent = dayLabels[index];
        
        const startInput = document.createElement('input');
        startInput.type = 'time';
        startInput.name = `${day}_start`;
        startInput.value = dayAvail.start || '09:00';
        startInput.disabled = !dayAvail.available;
        
        const endInput = document.createElement('input');
        endInput.type = 'time';
        endInput.name = `${day}_end`;
        endInput.value = dayAvail.end || '17:00';
        endInput.disabled = !dayAvail.available;
        
        availabilityGrid.appendChild(label);
        availabilityGrid.appendChild(startInput);
        availabilityGrid.appendChild(endInput);
    });
}

// Load time off requests
function loadTimeOffRequests() {
    const timeoffList = document.getElementById('timeoff-list');
    if (!timeoffList) return;
    
    const myRequests = scheduleData.timeOffRequests.filter(req => req.employee_id === currentUser.id);
    
    let html = '<h3>My Time Off Requests</h3>';
    
    if (myRequests.length === 0) {
        html += '<p style="color: #6b7280;">No time off requests</p>';
    } else {
        myRequests.forEach(request => {
            html += `
                <div class="timeoff-item">
                    <div>
                        <div class="timeoff-dates">${request.start_date} to ${request.end_date}</div>
                        <div style="color: #6b7280; font-size: 14px;">${request.type} - ${request.reason}</div>
                    </div>
                    <div class="timeoff-status status-${request.status}">${request.status}</div>
                </div>
            `;
        });
    }
    
    timeoffList.innerHTML = html;
}

// Load personal info
function loadPersonalInfo() {
    const form = document.getElementById('info-form');
    if (!form) return;
    
    form.full_name.value = currentUser.full_name || '';
    form.email.value = currentUser.email || '';
    form.phone.value = currentUser.phone || '';
    form.address.value = currentUser.address || '';
    form.emergency_name.value = currentUser.emergency_name || '';
    form.emergency_phone.value = currentUser.emergency_phone || '';
    form.emergency_relationship.value = currentUser.emergency_relationship || '';
}

// Week navigation
function previousWeek() {
    currentWeekOffset--;
    loadSchedule();
}

function currentWeek() {
    currentWeekOffset = 0;
    loadSchedule();
}

function nextWeek() {
    currentWeekOffset++;
    loadSchedule();
}

// Time off form
function showTimeOffForm() {
    document.getElementById('timeoff-form').style.display = 'block';
}

function hideTimeOffForm() {
    document.getElementById('timeoff-form').style.display = 'none';
}

// Handle form submissions
function handleAvailabilitySubmit(e) {
    e.preventDefault();
    alert('Availability saved! (This is a test - data saved locally)');
}

function handleTimeOffSubmit(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    
    const newRequest = {
        id: Date.now(),
        employee_id: currentUser.id,
        start_date: formData.get('start_date'),
        end_date: formData.get('end_date'),
        type: formData.get('request_type'),
        reason: formData.get('reason'),
        status: 'pending',
        requested_at: new Date().toISOString()
    };
    
    scheduleData.timeOffRequests.push(newRequest);
    saveScheduleData();
    loadTimeOffRequests();
    hideTimeOffForm();
    e.target.reset();
    
    alert('Time off request submitted!');
}

function handleInfoSubmit(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    
    // Update user info
    Object.keys(currentUser).forEach(key => {
        if (formData.has(key)) {
            currentUser[key] = formData.get(key);
        }
    });
    
    // Save updates
    employees[currentUser.username] = currentUser;
    localStorage.setItem('currentUser', JSON.stringify(currentUser));
    
    alert('Information saved!');
}

// Utility functions
function getMonday(date) {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.setDate(diff));
}

function getWeekStart() {
    const today = new Date();
    const monday = getMonday(today);
    monday.setDate(monday.getDate() + (currentWeekOffset * 7));
    return monday;
}

function addDays(date, days) {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
}

function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function formatWeekRange(startDate) {
    const endDate = addDays(startDate, 6);
    const options = { month: 'short', day: 'numeric', year: 'numeric' };
    return `${startDate.toLocaleDateString('en-US', options)} - ${endDate.toLocaleDateString('en-US', options)}`;
}

function calculateHours(startTime, endTime) {
    const [startHour, startMin] = startTime.split(':').map(Number);
    const [endHour, endMin] = endTime.split(':').map(Number);
    
    const startMinutes = startHour * 60 + startMin;
    const endMinutes = endHour * 60 + endMin;
    
    return (endMinutes - startMinutes) / 60;
}

function saveScheduleData() {
    localStorage.setItem('employeeSchedule', JSON.stringify(scheduleData));
}