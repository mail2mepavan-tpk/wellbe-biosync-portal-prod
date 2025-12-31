/**
 * Debug helper for patient check-in master_patient_id capture
 * This file adds logging to help diagnose why master_patient_id isn't being captured
 */

console.log('🔍 Patient Check-in Debug Script Loaded');

// Wait for page to load
window.addEventListener('DOMContentLoaded', function() {
    console.log('🔍 DOM Loaded - Checking patient lookup setup...');
    
    // Check if patient lookup is available
    setTimeout(() => {
        if (window.patientLookup) {
            console.log('✅ Patient lookup is available:', window.patientLookup);
            console.log('📍 API Endpoint:', window.patientLookup.apiEndpoint);
            
            // Test the lookup directly
            testLookup();
        } else {
            console.error('❌ Patient lookup NOT available!');
        }
    }, 1000);
});

// Test function
async function testLookup() {
    console.log('🧪 Testing patient lookup with Silvio\'s phone...');
    try {
        const result = await window.patientLookup.lookupPatient('248-722-2005');
        console.log('🎯 Lookup result:', result);
        if (result && result.id) {
            console.log('✅ Master Patient ID found:', result.id);
        } else {
            console.log('❌ No patient found');
        }
    } catch (error) {
        console.error('❌ Lookup error:', error);
    }
}

// Override submitCheckIn to add extra logging
if (typeof submitCheckIn !== 'undefined') {
    const originalSubmitCheckIn = submitCheckIn;
    window.submitCheckIn = async function() {
        console.log('🚀 submitCheckIn intercepted - adding debug logging...');
        
        // Log the current state
        console.log('📋 Current form data:', typeof formData !== 'undefined' ? formData : 'formData not defined');
        console.log('🔍 Patient lookup available?', !!window.patientLookup);
        
        // Call original function
        return originalSubmitCheckIn.apply(this, arguments);
    };
    console.log('✅ submitCheckIn override installed');
} else {
    console.log('⚠️ submitCheckIn not found - will retry...');
    
    // Retry after a delay
    setTimeout(() => {
        if (typeof submitCheckIn !== 'undefined') {
            const originalSubmitCheckIn = submitCheckIn;
            window.submitCheckIn = async function() {
                console.log('🚀 submitCheckIn intercepted (delayed) - adding debug logging...');
                
                // Log the current state
                console.log('📋 Current form data:', typeof formData !== 'undefined' ? formData : 'formData not defined');
                console.log('🔍 Patient lookup available?', !!window.patientLookup);
                
                // Call original function
                return originalSubmitCheckIn.apply(this, arguments);
            };
            console.log('✅ submitCheckIn override installed (delayed)');
        }
    }, 2000);
}