// Function to regenerate schedule for current week
function regenerateScheduleForCurrentWeek() {
    const today = new Date();
    const currentWeekStart = getWeekStart();
    
    // Clear existing shifts
    scheduleData.shifts = [];
    
    // Helper to add a shift
    function addShift(employeeId, dayOffset, startTime, endTime, location, role) {
        const employee = Object.values(employees).find(e => e.id === employeeId);
        if (!employee) return;
        
        scheduleData.shifts.push({
            id: scheduleData.shifts.length + 1,
            employee_id: employeeId,
            employee_name: employee.full_name,
            date: formatDate(addDays(currentWeekStart, dayOffset)),
            start_time: startTime,
            end_time: endTime,
            location: location,
            role: role,
            status: 'scheduled'
        });
    }
    
    // Schedule for Week (Sunday = 0, Monday = 1, etc.)
    
    // John Doe - Massage Therapist
    addShift(1, 1, '09:00', '17:00', 'Birmingham', 'Massage Therapist'); // Monday
    addShift(1, 2, '12:00', '20:00', 'Birmingham', 'Massage Therapist'); // Tuesday
    addShift(1, 3, '09:00', '17:00', 'Birmingham', 'Massage Therapist'); // Wednesday
    addShift(1, 5, '10:00', '18:00', 'Birmingham', 'Massage Therapist'); // Friday
    
    // Jane Smith - Manager
    addShift(2, 1, '08:00', '17:00', 'Birmingham', 'Manager'); // Monday
    addShift(2, 2, '08:00', '17:00', 'Birmingham', 'Manager'); // Tuesday
    addShift(2, 3, '08:00', '17:00', 'Birmingham', 'Manager'); // Wednesday
    addShift(2, 4, '08:00', '17:00', 'Birmingham', 'Manager'); // Thursday
    addShift(2, 5, '08:00', '16:00', 'Birmingham', 'Manager'); // Friday
    
    // Sarah Johnson - Massage Therapist
    addShift(4, 1, '10:00', '18:00', 'Birmingham', 'Massage Therapist'); // Monday
    addShift(4, 2, '09:00', '17:00', 'Birmingham', 'Massage Therapist'); // Tuesday
    addShift(4, 4, '11:00', '19:00', 'Birmingham', 'Massage Therapist'); // Thursday
    addShift(4, 5, '09:00', '15:00', 'Birmingham', 'Massage Therapist'); // Friday
    addShift(4, 6, '09:00', '13:00', 'Birmingham', 'Massage Therapist'); // Saturday
    
    // Dr. Mike Chen - Chiropractor
    addShift(5, 1, '09:00', '18:00', 'Berkley', 'Chiropractor'); // Monday
    addShift(5, 2, '09:00', '18:00', 'Berkley', 'Chiropractor'); // Tuesday
    addShift(5, 3, '12:00', '20:00', 'Berkley', 'Chiropractor'); // Wednesday
    addShift(5, 4, '09:00', '18:00', 'Berkley', 'Chiropractor'); // Thursday
    addShift(5, 5, '09:00', '17:00', 'Berkley', 'Chiropractor'); // Friday
    
    // Lisa Martinez - Front Desk
    addShift(6, 0, '08:00', '14:00', 'Birmingham', 'Front Desk'); // Sunday
    addShift(6, 1, '07:00', '15:00', 'Birmingham', 'Front Desk'); // Monday
    addShift(6, 2, '07:00', '15:00', 'Birmingham', 'Front Desk'); // Tuesday
    addShift(6, 3, '07:00', '15:00', 'Birmingham', 'Front Desk'); // Wednesday
    addShift(6, 4, '07:00', '15:00', 'Birmingham', 'Front Desk'); // Thursday
    addShift(6, 5, '07:00', '15:00', 'Birmingham', 'Front Desk'); // Friday
    
    // Admin has flexible schedule - only some days
    addShift(3, 1, '09:00', '17:00', 'All Locations', 'Administrator'); // Monday
    addShift(3, 3, '09:00', '17:00', 'All Locations', 'Administrator'); // Wednesday
    addShift(3, 5, '09:00', '14:00', 'All Locations', 'Administrator'); // Friday
    
    // Save the updated schedule
    saveScheduleData();
    
    // Reload the display
    loadSchedule();
}

// Add this function to the main scheduling.js file
window.regenerateSchedule = regenerateScheduleForCurrentWeek;