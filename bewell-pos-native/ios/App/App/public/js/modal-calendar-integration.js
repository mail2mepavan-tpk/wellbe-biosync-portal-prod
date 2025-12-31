// Modal Calendar Integration for Front Desk Booking
// This integrates the calendar widget specifically with the New Appointment modal

(function() {
    'use strict';
    
    console.log('Modal Calendar Integration loaded');
    
    function initializeModalCalendar() {
        console.log('Initializing modal calendar integration...');
        
        // Get modal-specific fields
        const modalDateField = document.getElementById('modalAppointmentDate');
        const modalTimeField = document.getElementById('modalAppointmentTime');
        const modalProviderField = document.getElementById('modalProviderSelect');
        const modalServiceField = document.getElementById('modalServiceSelect');
        
        if (!modalDateField || !modalTimeField) {
            console.log('Modal fields not found yet, retrying...');
            setTimeout(initializeModalCalendar, 500);
            return;
        }
        
        console.log('Modal fields found, setting up calendar integration...');
        
        // Hide original fields
        const dateFormGroup = modalDateField.closest('.form-group');
        const timeFormGroup = modalTimeField.closest('.form-group');
        const formRow = dateFormGroup.closest('.form-row');
        
        // Create combined date/time field
        const combinedGroup = document.createElement('div');
        combinedGroup.className = 'form-group';
        combinedGroup.innerHTML = `
            <label class="form-label">Date & Time</label>
            <input type="text" class="form-input" id="modal-datetime-combined" 
                   readonly style="background: #f5f5f5; cursor: pointer;" 
                   placeholder="Click to select date and time">
        `;
        
        // Replace the form row with our single field
        formRow.parentNode.insertBefore(combinedGroup, formRow);
        formRow.style.display = 'none';
        
        const combinedField = document.getElementById('modal-datetime-combined');
        
        // Update combined field when values change
        function updateModalCombinedField() {
            if (modalDateField.value && modalTimeField.value) {
                const date = new Date(modalDateField.value);
                const dateStr = date.toLocaleDateString('en-US', { 
                    weekday: 'short',
                    month: 'short', 
                    day: 'numeric',
                    year: 'numeric'
                });
                combinedField.value = `${dateStr} at ${modalTimeField.value}`;
            } else {
                combinedField.value = '';
            }
        }
        
        // Click handler for combined field
        combinedField.addEventListener('click', function(e) {
            e.preventDefault();
            console.log('Modal combined field clicked');
            
            // Get fresh references to the fields in case they were replaced
            const currentProviderField = document.getElementById('modalProviderSelect');
            const currentServiceField = document.getElementById('modalServiceSelect');
            
            const providerId = currentProviderField?.value;
            const serviceId = currentServiceField?.value;
            
            if (!serviceId || serviceId === '') {
                alert('Please select a service first');
                if (currentServiceField) currentServiceField.focus();
                return;
            }
            
            if (!providerId || providerId === '') {
                alert('Please select a provider first');
                if (currentProviderField) currentProviderField.focus();
                return;
            }
            
            // Show the calendar widget with modal-specific callback
            if (window.showCalendarWidget) {
                // Store original values for comparison
                const originalDate = modalDateField.value;
                const originalTime = modalTimeField.value;
                
                // Override the confirm function to update modal fields
                window.confirmDateTime = function() {
                    if (window.selectedDateTime) {
                        const date = window.selectedDateTime.date;
                        let time = window.selectedDateTime.time;
                        
                        // Convert 12-hour format to 24-hour format for time input
                        if (time.includes('AM') || time.includes('PM')) {
                            const [timePart, period] = time.split(' ');
                            let [hours, minutes] = timePart.split(':');
                            hours = parseInt(hours);
                            
                            if (period === 'PM' && hours !== 12) {
                                hours += 12;
                            } else if (period === 'AM' && hours === 12) {
                                hours = 0;
                            }
                            
                            time = `${hours.toString().padStart(2, '0')}:${minutes}`;
                        }
                        
                        // Update modal fields
                        modalDateField.value = date;
                        modalTimeField.value = time;
                        
                        // Update combined display
                        updateModalCombinedField();
                        
                        // Close the widget
                        if (window.closeCalendarWidget) {
                            window.closeCalendarWidget();
                        }
                        
                        // Trigger change events
                        modalDateField.dispatchEvent(new Event('change', { bubbles: true }));
                        modalTimeField.dispatchEvent(new Event('change', { bubbles: true }));
                        
                        console.log('Modal date/time updated:', date, time);
                    }
                };
                
                window.showCalendarWidget(providerId, serviceId);
            } else {
                console.error('Calendar widget not loaded!');
                alert('Calendar widget not loaded. Please refresh the page.');
            }
        });
        
        // Watch for manual changes to update combined field
        modalDateField.addEventListener('change', updateModalCombinedField);
        modalTimeField.addEventListener('change', updateModalCombinedField);
        
        // Initial update
        updateModalCombinedField();
        
        console.log('Modal calendar integration complete!');
    }
    
    // Wait for DOM and then initialize
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function() {
            setTimeout(initializeModalCalendar, 100);
        });
    } else {
        setTimeout(initializeModalCalendar, 100);
    }
    
    // Also try when modal is opened
    const originalOpenNewAppointmentModal = window.openNewAppointmentModal;
    if (originalOpenNewAppointmentModal) {
        window.openNewAppointmentModal = function() {
            originalOpenNewAppointmentModal.apply(this, arguments);
            setTimeout(initializeModalCalendar, 100);
        };
    }
    
})();