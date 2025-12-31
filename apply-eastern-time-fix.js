/**
 * Eastern Time Fix for Be Well Accounting System
 * This script fixes the timezone issue where reports show the wrong date
 * 
 * Problem: System was showing Wednesday August 6 instead of Thursday August 7
 * Cause: JavaScript Date objects use local computer timezone which can differ from Eastern Time
 * Solution: Always use Eastern Time (America/New_York) for all date calculations
 */

// Function to get current date in Eastern Time zone
function getEasternDateString() {
    const easternTime = new Date().toLocaleString("en-US", { timeZone: "America/New_York" });
    const easternDate = new Date(easternTime);
    
    const year = easternDate.getFullYear();
    const month = String(easternDate.getMonth() + 1).padStart(2, '0');
    const day = String(easternDate.getDate()).padStart(2, '0');
    
    return `${year}-${month}-${day}`;
}

// Override the Date prototype to add Eastern Time methods
Date.prototype.toEasternDateString = function() {
    const easternTime = this.toLocaleString("en-US", { timeZone: "America/New_York" });
    const easternDate = new Date(easternTime);
    
    const year = easternDate.getFullYear();
    const month = String(easternDate.getMonth() + 1).padStart(2, '0');
    const day = String(easternDate.getDate()).padStart(2, '0');
    
    return `${year}-${month}-${day}`;
};

// Helper to get formatted date for display
Date.prototype.toEasternDisplayString = function() {
    return this.toLocaleDateString('en-US', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        timeZone: 'America/New_York'
    });
};

// Test current dates
console.log('🕐 Eastern Time Fix Applied');
console.log('System Date (en-CA):', new Date().toLocaleDateString('en-CA'));
console.log('Eastern Date:', getEasternDateString());
console.log('Eastern Display:', new Date().toEasternDisplayString());

// Export for use
if (typeof window !== 'undefined') {
    window.getEasternDateString = getEasternDateString;
}

// Instructions for manual fix:
console.log(`
📝 To fix date issues throughout the system:

1. Replace all instances of:
   new Date().toLocaleDateString('en-CA')
   
   With:
   getEasternDateString()

2. For display dates, replace:
   new Date(date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
   
   With:
   new Date(date).toEasternDisplayString()

3. Add this script to the top of each HTML file:
   <script src="/apply-eastern-time-fix.js"></script>
`);