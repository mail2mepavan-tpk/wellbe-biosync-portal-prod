// Emergency duplicate removal script for front desk dashboard
// This script removes duplicate check-ins based on patient name and check-in time

function removeDuplicateCheckins() {
    // Get all check-ins from localStorage
    const storedData = localStorage.getItem('allCheckins');
    if (!storedData) {
        console.log('No check-ins found in localStorage');
        return;
    }
    
    const allCheckins = JSON.parse(storedData);
    console.log(`Found ${allCheckins.length} total check-ins`);
    
    // Create a map to track unique check-ins
    const uniqueMap = new Map();
    const duplicates = [];
    
    allCheckins.forEach(checkin => {
        // Create a unique key based on patient name and check-in time
        const key = `${checkin.name || checkin.patient_name}_${checkin.timeIn || checkin.check_in_time}`;
        
        if (!uniqueMap.has(key)) {
            // First occurrence - keep it
            uniqueMap.set(key, checkin);
        } else {
            // Duplicate found
            duplicates.push(checkin);
            console.log(`Duplicate found: ${checkin.name} at ${checkin.timeIn || checkin.check_in_time}`);
        }
    });
    
    console.log(`Found ${duplicates.length} duplicate entries`);
    
    // Convert map back to array
    const cleanedCheckins = Array.from(uniqueMap.values());
    
    // Save cleaned data back to localStorage
    localStorage.setItem('allCheckins', JSON.stringify(cleanedCheckins));
    
    console.log(`Cleaned data saved. Reduced from ${allCheckins.length} to ${cleanedCheckins.length} check-ins`);
    console.log('Refreshing page...');
    
    // Refresh the page to show cleaned data
    location.reload();
}

// Add this function to the window object so it can be called from console
window.removeDuplicateCheckins = removeDuplicateCheckins;

// Also run it automatically if this script is loaded
console.log('Duplicate removal script loaded. Running automatic cleanup...');
removeDuplicateCheckins();