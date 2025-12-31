/**
 * Fix for Accounting Date Timezone Issue
 * Problem: Reports showing Wednesday August 6 instead of Thursday August 7
 * Cause: Possible timezone conversion issue between UTC and Eastern Time
 * Solution: Ensure all date generation uses Eastern Time explicitly
 */

// Function to get the current date in Eastern Time
function getEasternDate() {
    // Create a new date object for the current time
    const now = new Date();
    
    // Get the Eastern Time string
    const easternTime = now.toLocaleString("en-US", { timeZone: "America/New_York" });
    
    // Parse it back to a date object
    const easternDate = new Date(easternTime);
    
    // Format as YYYY-MM-DD
    const year = easternDate.getFullYear();
    const month = String(easternDate.getMonth() + 1).padStart(2, '0');
    const day = String(easternDate.getDate()).padStart(2, '0');
    
    return `${year}-${month}-${day}`;
}

// Function to get formatted date string for display
function getFormattedDateString(dateStr) {
    // If no date string provided, use today's Eastern date
    if (!dateStr) {
        dateStr = getEasternDate();
    }
    
    // Create date object at noon to avoid timezone issues
    const dateParts = dateStr.split('-');
    const dateObj = new Date(
        parseInt(dateParts[0]), 
        parseInt(dateParts[1]) - 1, 
        parseInt(dateParts[2]),
        12, 0, 0 // Set to noon to avoid DST issues
    );
    
    // Format for display
    return dateObj.toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        timeZone: 'America/New_York'
    });
}

// Test the functions
console.log('Current Eastern Date (YYYY-MM-DD):', getEasternDate());
console.log('Formatted for display:', getFormattedDateString());

// Check what the system is currently showing
const systemDate = new Date().toLocaleDateString('en-CA');
console.log('System date (en-CA):', systemDate);
console.log('System formatted:', new Date(systemDate).toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
}));

// Export for use in other files
if (typeof window !== 'undefined') {
    window.getEasternDate = getEasternDate;
    window.getFormattedDateString = getFormattedDateString;
}