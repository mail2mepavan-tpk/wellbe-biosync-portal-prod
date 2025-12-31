/**
 * Fix for Unified Intake Form Submission
 * Ensures date_of_birth is properly included in form submissions
 */

// This script should be included at the end of unified-intake.html

(function() {
    // Override the submitToServer function to ensure date_of_birth is included
    const originalSubmitToServer = window.submitToServer;
    
    window.submitToServer = async function(payload) {
        console.log('[Fix] Original payload:', payload);
        
        // Ensure date_of_birth is at the top level
        if (!payload.date_of_birth && payload.dob) {
            payload.date_of_birth = payload.dob;
            console.log('[Fix] Added date_of_birth from dob field');
        }
        
        // Also check for other date formats
        if (!payload.date_of_birth) {
            const dateFields = ['dateOfBirth', 'birthdate', 'birth_date', 'DOB'];
            for (const field of dateFields) {
                if (payload[field]) {
                    payload.date_of_birth = payload[field];
                    console.log(`[Fix] Added date_of_birth from ${field} field`);
                    break;
                }
            }
        }
        
        // Log the fixed payload
        console.log('[Fix] Updated payload with date_of_birth:', payload.date_of_birth);
        
        // Call the original function with the fixed payload
        if (originalSubmitToServer) {
            return originalSubmitToServer.call(this, payload);
        }
        
        // Fallback implementation if original is not available
        if (window.location.protocol === 'file:') {
            console.log('Local testing mode - form data:', payload);
            await new Promise(resolve => setTimeout(resolve, 500));
            return { ok: true, id: 'local-test-' + Date.now() };
        }
        
        try {
            const res = await fetch('/.netlify/functions/patient-forms-handler', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...payload,
                    form_type: 'unified-intake',
                    submitted_at: new Date().toISOString()
                })
            });
            
            if (!res.ok) {
                throw new Error(`Server responded with ${res.status}`);
            }
            
            const result = await res.json();
            return { ok: true, id: result.form_id || result.id };
        } catch (error) {
            console.error('Submission error:', error);
            return { ok: false, error: error.message };
        }
    };
    
    // Don't override collectFormData anymore since the main form now has enhanced collection
    // Just log that the fix is loaded
    console.log('[Fix] Using enhanced form data collection from main form');
    
    // Add a helper to verify all fields are being captured
    window.verifyFormDataCollection = function() {
        const form = document.getElementById("intakeForm");
        if (!form) {
            console.error('[Fix] Form not found');
            return;
        }
        
        const data = window.collectFormData();
        console.log('[Fix] Form data verification:');
        console.log('- Total fields:', Object.keys(data).length);
        console.log('- Service fields:', Object.keys(data).filter(k => k.includes('.')).length);
        console.log('- Empty fields:', Object.entries(data).filter(([k,v]) => v === '').length);
        console.log('- Data:', data);
        
        return data;
    };
    
    console.log('[Fix] Unified intake form submission fix loaded');
})();