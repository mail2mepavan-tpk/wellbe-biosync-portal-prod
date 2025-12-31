/**
 * Patient Check-in Master Database Integration
 * Enhances check-in to use master patient database with client IDs
 */

// Add this to patient-checkin.html after the phone entry step
async function enhanceCheckInWithMasterLookup() {
    // After phone is entered, look up patient
    if (window.patientLookup && formData.phoneRaw) {
        try {
            console.log('Looking up patient by phone:', formData.phoneRaw);
            const patient = await window.patientLookup.lookupPatient(formData.phoneRaw);
            
            if (patient) {
                // Patient found - enhance form data
                formData.clientId = patient.client_id;
                formData.patientId = patient.id;
                formData.existingPatient = true;
                
                // Pre-fill name if not already entered
                if (!formData.name && patient.first_name && patient.last_name) {
                    formData.name = `${patient.first_name} ${patient.last_name}`;
                    
                    // Update the UI to show pre-filled name
                    const nameDisplay = document.querySelector('.response-text');
                    if (nameDisplay) {
                        nameDisplay.textContent = formData.name;
                    }
                }
                
                // Store patient info for later use
                formData.patientInfo = {
                    email: patient.email,
                    firstVisitLocation: patient.first_visit_location,
                    patientType: patient.patient_type,
                    ttEnrolled: patient.tt_enrolled,
                    hasBiosync: patient.has_biosync,
                    alerts: patient.alerts
                };
                
                // Show welcome back message
                const step3 = document.getElementById('step3');
                if (step3 && !step3.classList.contains('hidden')) {
                    const questionArea = step3.querySelector('.question-area');
                    const originalContent = questionArea.innerHTML;
                    
                    // Show welcome message
                    questionArea.innerHTML = `
                        <div style="text-align: center;">
                            <h1 style="color: #A47C5B; margin-bottom: 20px;">Welcome back, ${patient.first_name}!</h1>
                            <div style="background: #f0f4f8; padding: 20px; border-radius: 12px; margin: 20px auto; max-width: 500px;">
                                <p style="font-size: 18px; margin-bottom: 10px;">We found your records</p>
                                <div style="text-align: left; font-size: 16px; color: #666;">
                                    <div style="margin: 5px 0;"><strong>Client ID:</strong> ${patient.client_id}</div>
                                    <div style="margin: 5px 0;"><strong>Name:</strong> ${formData.name}</div>
                                    <div style="margin: 5px 0;"><strong>Phone:</strong> ${window.patientLookup.formatPhone(patient.phone)}</div>
                                    ${patient.tt_enrolled ? '<div style="margin: 10px 0; color: #A47C5B;"><strong>✓ Total Transformation Member</strong></div>' : ''}
                                </div>
                            </div>
                            <p style="font-size: 16px; color: #666; margin-top: 20px;">Continuing to next step...</p>
                        </div>
                    `;
                    
                    // Auto-advance after 3 seconds
                    setTimeout(() => {
                        questionArea.innerHTML = originalContent;
                        goToNext();
                    }, 3000);
                }
                
                console.log('Patient found and data enhanced:', patient.client_id);
            } else {
                // New patient
                formData.existingPatient = false;
                console.log('New patient - will create record on check-in');
            }
        } catch (error) {
            console.error('Patient lookup error:', error);
            // Continue without lookup data
        }
    }
}

// Enhanced submit function that creates/updates master patient record
async function submitCheckInWithMasterDB(originalSubmitCheckIn) {
    // Call the original function first
    await originalSubmitCheckIn();
    
    // Then sync with master database
    if (formData.clientId) {
        // Existing patient - log the check-in
        try {
            await fetch('/.netlify/functions/log-patient-activity', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    client_id: formData.clientId,
                    activity_type: 'check_in',
                    location: formData.location,
                    service: formData.primaryService,
                    additional_service: formData.secondaryService
                })
            });
            console.log('Patient activity logged');
        } catch (error) {
            console.error('Failed to log activity:', error);
        }
    } else if (!formData.existingPatient) {
        // New patient - create master record
        try {
            const nameParts = formData.name.split(' ');
            const firstName = nameParts[0] || '';
            const lastName = nameParts.slice(1).join(' ') || '';
            
            const response = await fetch('/.netlify/functions/create-patient-from-checkin', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    first_name: firstName,
                    last_name: lastName,
                    phone: formData.phone,
                    first_visit_location: formData.location,
                    first_visit_date: new Date().toISOString().split('T')[0],
                    first_visit_service: formData.primaryService,
                    patient_type: 'patient', // Default to 'patient' until business approves auto-Active
                    referral_source: 'Walk-in'
                })
            });
            
            if (response.ok) {
                const result = await response.json();
                console.log('New patient created:', result.client_id);
                
                // Update formData with new client ID
                formData.clientId = result.client_id;
                formData.patientId = result.id;
            }
        } catch (error) {
            console.error('Failed to create patient record:', error);
        }
    }
}

// Initialize on page load
document.addEventListener('DOMContentLoaded', function() {
    // Load patient lookup integration
    const script = document.createElement('script');
    script.src = '/js/patient-lookup-integration.js';
    script.onload = function() {
        console.log('Patient lookup integration loaded');
        
        // Override the goToNext function to add lookup after phone entry
        const originalGoToNext = window.goToNext;
        window.goToNext = async function() {
            // If we just entered phone (step 2), do the lookup
            if (currentStep === 2 && formData.phoneRaw) {
                await enhanceCheckInWithMasterLookup();
            }
            
            // Call original function
            if (originalGoToNext) {
                originalGoToNext();
            }
        };
        
        // Override submit function
        const originalSubmitCheckIn = window.submitCheckIn;
        window.submitCheckIn = async function() {
            await submitCheckInWithMasterDB(originalSubmitCheckIn);
        };
    };
    document.head.appendChild(script);
});