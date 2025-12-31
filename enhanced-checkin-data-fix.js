// Enhanced Check-in Data Capture Fix
// This script ensures phone number and Service 2 data are captured reliably

console.log('🔧 Enhanced Check-in Data Fix Loading...');

// Wait for DOM to be ready
document.addEventListener('DOMContentLoaded', function() {
    console.log('🔧 Data Fix: DOM ready, applying enhanced data capture');
    
    // Override the submitCheckin function to add extra validation
    if (typeof window.submitCheckin === 'function') {
        const originalSubmitCheckin = window.submitCheckin;
        
        window.submitCheckin = function(...args) {
            console.log('🔧 Data Fix: submitCheckin intercepted');
            
            // Validate critical data before submission
            const validation = validateCriticalData();
            if (!validation.valid) {
                console.error('❌ Data Fix: Critical data validation failed:', validation.errors);
                alert('Check-in data incomplete: ' + validation.errors.join(', '));
                return;
            }
            
            console.log('✅ Data Fix: Critical data validation passed');
            return originalSubmitCheckin.apply(this, args);
        };
        
        console.log('✅ Data Fix: submitCheckin function enhanced');
    }
    
    // Function to validate critical data
    function validateCriticalData() {
        const errors = [];
        
        // Check phone number
        if (!window.phoneNumber || !window.phoneDigits) {
            errors.push('Phone number missing');
        } else if (window.phoneDigits.length !== 10) {
            errors.push('Phone number incomplete (need 10 digits)');
        }
        
        // Check services
        if (!window.primaryService) {
            errors.push('Primary service not selected');
        }
        
        // Note: Secondary service is optional, but log if missing
        if (!window.secondaryService || window.secondaryService === 'none') {
            console.log('ℹ️ Data Fix: No secondary service selected (this is okay)');
        }
        
        return {
            valid: errors.length === 0,
            errors: errors
        };
    }
    
    // Enhanced logging for debugging
    function logDataState(context) {
        console.log(`🔍 Data Fix [${context}]:`, {
            phoneDigits: window.phoneDigits,
            phoneNumber: window.phoneNumber,
            primaryService: window.primaryService,
            secondaryService: window.secondaryService,
            selectedLocation: window.selectedLocation,
            currentPatient: window.currentPatient ? 'Present' : 'Missing',
            timestamp: new Date().toISOString()
        });
    }
    
    // Log initial state
    logDataState('Initial');
    
    // Monitor data changes
    let lastDataCheck = {};
    
    setInterval(() => {
        const currentData = {
            phoneDigits: window.phoneDigits,
            phoneNumber: window.phoneNumber,
            primaryService: window.primaryService,
            secondaryService: window.secondaryService
        };
        
        // Check if data changed
        if (JSON.stringify(currentData) !== JSON.stringify(lastDataCheck)) {
            logDataState('Change Detected');
            lastDataCheck = currentData;
        }
    }, 2000);
    
    // Intercept API calls to log payloads
    const originalFetch = window.fetch;
    window.fetch = function(url, options) {
        if (url.includes('checkin-create')) {
            console.log('🔧 Data Fix: Intercepting checkin-create API call');
            
            try {
                const payload = JSON.parse(options.body);
                console.log('📤 Data Fix: API Payload:', payload);
                
                // Critical validation
                if (!payload.phone || payload.phone.length !== 10) {
                    console.error('❌ Data Fix: Phone missing or invalid in API payload!');
                }
                
                if (!payload.sub_service && window.secondaryService && window.secondaryService !== 'none') {
                    console.error('❌ Data Fix: sub_service missing in API payload but secondaryService exists!');
                }
                
                console.log('✅ Data Fix: API call proceeding...');
            } catch (e) {
                console.warn('⚠️ Data Fix: Could not parse API payload for validation');
            }
        }
        
        return originalFetch.apply(this, arguments);
    };
    
    console.log('✅ Data Fix: Enhanced logging and validation installed');
});

// Backup data capture function
window.captureDataForDebug = function() {
    const debugData = {
        timestamp: new Date().toISOString(),
        location: window.location.href,
        phoneDigits: window.phoneDigits,
        phoneNumber: window.phoneNumber,
        primaryService: window.primaryService,
        secondaryService: window.secondaryService,
        selectedLocation: window.selectedLocation,
        currentPatient: window.currentPatient,
        localStorage: {
            device_id: localStorage.getItem('device_id')
        }
    };
    
    console.log('🔍 Debug Data Capture:', debugData);
    return debugData;
};

console.log('🔧 Enhanced Check-in Data Fix Loaded Successfully');