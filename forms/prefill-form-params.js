// Prefill form from URL parameters
function prefillFormFromURL() {
    const urlParams = new URLSearchParams(window.location.search);
    
    // Common fields across all forms
    const fieldMappings = {
        'first_name': ['first-name', 'first_name', 'firstName'],
        'last_name': ['last-name', 'last_name', 'lastName'],
        'email': ['email', 'patient-email', 'patient_email'],
        'phone': ['phone', 'mobile-phone', 'patient-phone', 'patient_phone'],
        'dob': ['dob', 'date-of-birth', 'date_of_birth', 'dateOfBirth'],
        'address': ['address', 'street-address', 'patient_address'],
        'city': ['city', 'patient_city'],
        'state': ['state', 'patient_state'],
        'zip': ['zip', 'zip-code', 'patient_zip']
    };
    
    // Try to fill each field
    for (const [paramName, fieldIds] of Object.entries(fieldMappings)) {
        const value = urlParams.get(paramName);
        if (value) {
            // Try each possible field ID
            for (const fieldId of fieldIds) {
                const field = document.getElementById(fieldId);
                if (field) {
                    field.value = decodeURIComponent(value);
                    break;
                }
            }
        }
    }
    
    // Show a notice if any fields were prefilled
    const hasPrefilledData = Array.from(urlParams.keys()).some(key => 
        Object.keys(fieldMappings).includes(key)
    );
    
    if (hasPrefilledData) {
        // Create or show prefill notice
        const notice = document.createElement('div');
        notice.className = 'prefill-notice';
        notice.style.cssText = `
            background: #e8f5e9;
            border: 1px solid #4caf50;
            padding: 1rem;
            margin-bottom: 1rem;
            border-radius: 6px;
            color: #2e7d32;
            text-align: center;
        `;
        notice.innerHTML = '✓ Some information has been pre-filled for you. Please review and complete all sections.';
        
        // Insert after form header if it exists
        const formHeader = document.querySelector('.form-header');
        if (formHeader && formHeader.nextSibling) {
            formHeader.parentNode.insertBefore(notice, formHeader.nextSibling);
        }
    }
}

// Auto-run on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', prefillFormFromURL);
} else {
    prefillFormFromURL();
}