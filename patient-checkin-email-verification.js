/**
 * Email Verification Enhancement for Multiple Patients
 * Add this to patient-checkin.html to handle multiple patients with same phone
 */

// Add this HTML after step2 (phone number) in the HTML:
/*
<!-- Step 2.5: Email Verification (shown only when multiple patients found) -->
<div class="step hidden" id="stepEmailVerify">
    <div class="question-area">
        <h1>Please Verify Your Email</h1>
        <p id="multiplePatientMessage">We have multiple patients with this phone number. Please enter your email to continue.</p>
        <div class="input-display empty" id="emailVerifyDisplay">Enter your email address</div>
    </div>
    <div class="keyboard-container">
        <div class="email-input-container" style="display: flex; flex-direction: column; align-items: center; gap: 20px;">
            <input type="email" id="emailVerifyInput" 
                   placeholder="your.email@example.com"
                   style="width: 80%; max-width: 500px; padding: 20px; font-size: 1.8rem; 
                          background: rgba(255,255,255,0.1); border: 2px solid rgba(164,124,91,0.5); 
                          border-radius: 8px; color: white; text-align: center;"
                   onkeyup="handleEmailKeyup(event)">
            <button class="key next" onclick="verifyEmail()" style="padding: 15px 40px;">
                Continue →
            </button>
        </div>
    </div>
</div>
*/

// Store found patients
let multiplePatients = [];
let emailVerificationActive = false;

// Modified updatePhoneDisplayFast function - add this check when phone is complete
function checkForMultiplePatients() {
    if (formData.phoneRaw.length === 10 && !emailVerificationActive) {
        // Check for multiple patients
        checkMultiplePatientsAsync();
    }
}

// Check for multiple patients with this phone
async function checkMultiplePatientsAsync() {
    try {
        const phone = formData.phoneRaw;
        
        // Modified request to get ALL patients with this phone
        const response = await fetch('/.netlify/functions/patient-lookup-multiple', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ 
                phone: phone,
                returnMultiple: true  // New parameter
            })
        });
        
        if (response.ok) {
            const result = await response.json();
            
            if (result.patients && result.patients.length > 1) {
                // Multiple patients found!
                multiplePatients = result.patients;
                showEmailVerification(result.patients.length);
            } else if (result.patients && result.patients.length === 1) {
                // Single patient - pre-fill name and continue
                const patient = result.patients[0];
                formData.name = `${patient.first_name} ${patient.last_name}`.toUpperCase();
                formData.patientId = patient.id;
                formData.email = patient.email;
                
                // Continue to next step
                nextStep();
            } else {
                // No patient found - new patient
                nextStep();
            }
        } else {
            // Error or no response - continue normal flow
            nextStep();
        }
    } catch (error) {
        console.error('Multiple patient check error:', error);
        // On error, continue normal flow
        nextStep();
    }
}

// Show email verification screen
function showEmailVerification(patientCount) {
    emailVerificationActive = true;
    
    // Update message
    const message = document.getElementById('multiplePatientMessage');
    message.textContent = `We found ${patientCount} patients with this phone number. Please enter your email address to continue.`;
    
    // Hide phone step, show email verification
    document.getElementById('step2').classList.remove('active');
    document.getElementById('step2').classList.add('hidden');
    document.getElementById('stepEmailVerify').classList.remove('hidden');
    document.getElementById('stepEmailVerify').classList.add('active');
    
    // Focus on email input
    setTimeout(() => {
        document.getElementById('emailVerifyInput').focus();
    }, 100);
}

// Handle email keyup (for enter key)
function handleEmailKeyup(event) {
    if (event.key === 'Enter') {
        verifyEmail();
    }
    
    // Update display
    const email = event.target.value;
    const display = document.getElementById('emailVerifyDisplay');
    if (email) {
        display.textContent = email;
        display.classList.remove('empty');
    } else {
        display.textContent = 'Enter your email address';
        display.classList.add('empty');
    }
}

// Verify email and find matching patient
async function verifyEmail() {
    const email = document.getElementById('emailVerifyInput').value.trim().toLowerCase();
    
    if (!email) {
        alert('Please enter your email address');
        return;
    }
    
    // Basic email validation
    if (!email.includes('@') || !email.includes('.')) {
        alert('Please enter a valid email address');
        return;
    }
    
    // Find matching patient
    const matchedPatient = multiplePatients.find(p => 
        p.email && p.email.toLowerCase() === email
    );
    
    if (matchedPatient) {
        // Found the patient!
        formData.name = `${matchedPatient.first_name} ${matchedPatient.last_name}`.toUpperCase();
        formData.patientId = matchedPatient.id;
        formData.email = matchedPatient.email;
        formData.existingPatient = true;
        
        // Hide email verification, show name step (pre-filled)
        document.getElementById('stepEmailVerify').classList.add('hidden');
        document.getElementById('step1').classList.remove('hidden');
        document.getElementById('step1').classList.add('active');
        
        // Pre-fill name
        if (document.getElementById('nameInput')) {
            document.getElementById('nameInput').value = formData.name;
        }
        
        updateProgress();
        emailVerificationActive = false;
    } else {
        // Email not found - could be new patient or typo
        if (confirm('We couldn\'t find that email in our system. Would you like to continue as a new patient?')) {
            formData.email = email;
            formData.existingPatient = false;
            
            // Continue to name step
            document.getElementById('stepEmailVerify').classList.add('hidden');
            document.getElementById('step1').classList.remove('hidden');
            document.getElementById('step1').classList.add('active');
            
            updateProgress();
            emailVerificationActive = false;
        } else {
            // Let them try again
            document.getElementById('emailVerifyInput').select();
        }
    }
}

// Add this to the existing updatePhoneDisplayFast function
// Right after the phone is complete (10 digits):
/*
if (raw.length === 10) {
    formData.phone = `${raw.slice(0,3)}-${raw.slice(3,6)}-${raw.slice(6)}`;
    // Add this line:
    checkForMultiplePatients();
}
*/