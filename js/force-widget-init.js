// Force Widget Initialization
// This ensures the calendar widgets are properly initialized on the front-desk-booking page

(function() {
    'use strict';
    
    console.log('Force Widget Init - Starting');
    
    // Function to initialize widgets
    function initializeWidgets() {
        console.log('Force Widget Init - Checking for form fields...');
        
        // Try multiple possible field IDs
        const dateField = document.getElementById('appointmentDate') || document.getElementById('date');
        const timeField = document.getElementById('appointmentTime') || document.getElementById('time');
        const providerField = document.getElementById('providerSelect') || document.getElementById('provider');
        const serviceField = document.getElementById('service');
        
        if (!dateField || !timeField) {
            console.log('Force Widget Init - Date/Time fields not found yet, retrying...');
            setTimeout(initializeWidgets, 500);
            return;
        }
        
        console.log('Force Widget Init - Fields found, setting up integrated calendar...');
        
        // Hide original fields
        dateField.style.display = 'none';
        timeField.style.display = 'none';
        
        // Check if combined field already exists
        let combinedField = document.getElementById('datetime-combined');
        if (combinedField) {
            console.log('Force Widget Init - Combined field already exists');
            return;
        }
        
        // Create combined field
        combinedField = document.createElement('input');
        combinedField.type = 'text';
        combinedField.id = 'datetime-combined';
        combinedField.placeholder = 'Click to select date and time';
        combinedField.readOnly = true;
        combinedField.style.cursor = 'pointer';
        combinedField.className = dateField.className || 'form-control';
        combinedField.style.width = '100%';
        combinedField.style.padding = '0.75rem';
        combinedField.style.border = '1px solid #ddd';
        combinedField.style.borderRadius = '4px';
        combinedField.style.fontSize = '1rem';
        combinedField.style.backgroundColor = '#f8f9fa';
        
        // Insert after the time field's parent div
        const timeParent = timeField.parentNode;
        timeParent.appendChild(combinedField);
        
        // Update combined field when values change
        function updateCombinedField() {
            if (dateField.value && timeField.value) {
                const date = new Date(dateField.value);
                const dateStr = date.toLocaleDateString('en-US', { 
                    month: 'short', 
                    day: 'numeric',
                    year: 'numeric'
                });
                combinedField.value = `${dateStr} at ${timeField.value}`;
            } else {
                combinedField.value = '';
            }
        }
        
        // Add click handler
        combinedField.addEventListener('click', function(e) {
            e.preventDefault();
            console.log('Combined field clicked');
            
            const providerId = providerField?.value;
            const serviceId = serviceField?.value;
            
            if (!providerId) {
                alert('Please select a provider first');
                return;
            }
            
            if (!serviceId) {
                alert('Please select a service first');
                return;
            }
            
            if (window.showCalendarWidget) {
                console.log('Calling showCalendarWidget with:', providerId, serviceId);
                window.showCalendarWidget(providerId, serviceId);
            } else if (window.showAvailabilityWidget) {
                console.log('Falling back to showAvailabilityWidget');
                window.showAvailabilityWidget(providerId, serviceId, dateField.value);
            } else {
                console.error('No calendar widget function found!');
                alert('Calendar widget not loaded. Please refresh the page.');
            }
        });
        
        // Also update the label if it exists
        const timeLabel = timeField.parentNode.querySelector('label');
        if (timeLabel && timeLabel.textContent.includes('Time')) {
            timeLabel.textContent = 'Date & Time';
        }
        
        // Watch for changes
        const observer = new MutationObserver(() => updateCombinedField());
        if (dateField) observer.observe(dateField, { attributes: true, attributeFilter: ['value'] });
        if (timeField) observer.observe(timeField, { attributes: true, attributeFilter: ['value'] });
        
        // Initial update
        updateCombinedField();
        
        console.log('Force Widget Init - Setup complete!');
    }
    
    // Start initialization
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeWidgets);
    } else {
        // DOM already loaded, initialize immediately
        setTimeout(initializeWidgets, 100);
    }
    
    // Also try on window load as backup
    window.addEventListener('load', function() {
        setTimeout(initializeWidgets, 1000);
    });
    
})();