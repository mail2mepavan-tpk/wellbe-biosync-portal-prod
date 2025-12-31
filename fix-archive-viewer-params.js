// Fix for Archive Viewer Parameter Issue
// Ensures displayArchiveData gets all required parameters

(function() {
    'use strict';
    
    console.log('[Archive Viewer Fix] Initializing parameter fix...');
    
    // Override displayArchiveData to handle missing parameters
    if (window.displayArchiveData) {
        const originalDisplayArchiveData = window.displayArchiveData;
        
        window.displayArchiveData = function(data, dates, location, viewMode) {
            // If called with only data parameter, fill in the missing ones
            if (arguments.length === 1 && Array.isArray(data)) {
                console.log('[Archive Viewer Fix] Fixing missing parameters for displayArchiveData');
                
                // Get values from the form
                const dateInput = document.getElementById('archiveDate');
                const locationSelect = document.getElementById('locationFilter') || document.getElementById('officeFilter');
                const viewModeSelect = document.getElementById('viewMode');
                
                // Extract dates from data if possible
                if (!dates && data.length > 0) {
                    const uniqueDates = [...new Set(data.map(item => item.dateIn || item.date_in))].filter(d => d);
                    dates = uniqueDates.sort();
                }
                
                // Use form values or defaults
                location = location || (locationSelect ? locationSelect.value : 'all');
                viewMode = viewMode || (viewModeSelect ? viewModeSelect.value : 'daily');
                
                console.log('[Archive Viewer Fix] Using parameters:', { 
                    dataLength: data.length, 
                    dates: dates || 'none', 
                    location, 
                    viewMode 
                });
            }
            
            // Call original with all parameters
            return originalDisplayArchiveData.call(this, data, dates || [], location || 'all', viewMode || 'daily');
        };
    }
    
    console.log('[Archive Viewer Fix] Parameter fix applied');
})();