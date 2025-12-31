// Fix for Birmingham Check-in Location Persistence Issue
// Problem: After check-in completes and resets, the location is not properly preserved
// This causes Birmingham check-ins to save with missing or wrong location

(function() {
    console.log('🔧 Loading Check-in Location Persistence Fix...');
    
    // Override the startCheckIn function to ensure location is always loaded
    const originalStartCheckIn = window.startCheckIn;
    if (originalStartCheckIn) {
        window.startCheckIn = function() {
            console.log('🔧 [FIX] Enhanced startCheckIn with location persistence');
            
            // Call original function
            const result = originalStartCheckIn.apply(this, arguments);
            
            // Ensure location is properly set in formData
            const savedLocation = localStorage.getItem('kioskLocation');
            if (savedLocation && window.formData) {
                window.formData.location = savedLocation;
                console.log('✅ [FIX] Location restored to formData:', savedLocation);
            }
            
            return result;
        };
    }
    
    // Override resetToStart to ensure location is preserved
    const originalResetToStart = window.resetToStart;
    if (originalResetToStart) {
        window.resetToStart = function() {
            console.log('🔧 [FIX] Enhanced resetToStart with location preservation');
            
            // Save location before reset
            const savedLocation = localStorage.getItem('kioskLocation');
            
            // Call original reset
            const result = originalResetToStart.apply(this, arguments);
            
            // Restore location after reset
            if (savedLocation && window.formData) {
                window.formData.location = savedLocation;
                console.log('✅ [FIX] Location preserved after reset:', savedLocation);
            }
            
            return result;
        };
    }
    
    // Monitor formData.location and fix it if it becomes empty
    if (window.formData) {
        Object.defineProperty(window.formData, '_location', {
            value: window.formData.location,
            writable: true
        });
        
        Object.defineProperty(window.formData, 'location', {
            get: function() {
                // If location is empty, try to restore from localStorage
                if (!this._location || this._location === '') {
                    const saved = localStorage.getItem('kioskLocation');
                    if (saved) {
                        console.log('⚡ [FIX] Auto-restoring empty location from localStorage:', saved);
                        this._location = saved;
                    }
                }
                return this._location;
            },
            set: function(value) {
                console.log('📍 [FIX] Location being set to:', value);
                this._location = value;
            }
        });
    }
    
    // Fix for check-ins already missing location
    function fixExistingCheckins() {
        const allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
        const kioskLocation = localStorage.getItem('kioskLocation') || 'Birmingham';
        let fixedCount = 0;
        
        allCheckins.forEach(checkin => {
            if (!checkin.location || checkin.location === 'Unknown' || checkin.location === '') {
                checkin.location = kioskLocation;
                fixedCount++;
            }
        });
        
        if (fixedCount > 0) {
            localStorage.setItem('allCheckins', JSON.stringify(allCheckins));
            console.log(`✅ [FIX] Fixed ${fixedCount} check-ins with missing location (set to ${kioskLocation})`);
        }
    }
    
    // Run fix on load
    fixExistingCheckins();
    
    // Validate kiosk configuration
    const kioskLocation = localStorage.getItem('kioskLocation');
    if (!kioskLocation) {
        console.error('❌ [FIX] WARNING: Kiosk location not configured!');
        console.log('🔧 [FIX] To fix this, triple-click the Be Well logo and select a location');
        
        // If no location is set and we're on Birmingham domain, default to Birmingham
        if (window.location.hostname.includes('bewelllifestylecenters.com') && !window.location.search.includes('location=')) {
            console.log('🔧 [FIX] Defaulting to Birmingham location');
            localStorage.setItem('kioskLocation', 'Birmingham');
            if (window.formData) {
                window.formData.location = 'Birmingham';
            }
        }
    } else {
        console.log('✅ [FIX] Kiosk configured for location:', kioskLocation);
    }
    
    console.log('✅ Check-in Location Persistence Fix loaded successfully');
})();

// Export for use in patient-checkin.html
window.checkLocationPersistence = function() {
    const savedLocation = localStorage.getItem('kioskLocation');
    const formLocation = window.formData ? window.formData.location : 'N/A';
    
    console.log('=== Location Persistence Check ===');
    console.log('Saved kiosk location:', savedLocation);
    console.log('Current form location:', formLocation);
    console.log('Match:', savedLocation === formLocation ? '✅ YES' : '❌ NO');
    
    if (savedLocation && formLocation !== savedLocation) {
        console.log('🔧 Fixing location mismatch...');
        if (window.formData) {
            window.formData.location = savedLocation;
        }
    }
    
    return savedLocation === formLocation;
};