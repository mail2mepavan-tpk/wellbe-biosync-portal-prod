/**
 * Enhanced Patient Selection for Multiple Matches
 * Handles cases where phone AND email match multiple patients (e.g., parent's email for children)
 */

// HTML to add after step2 (phone number):
/*
<!-- Step 2.5: Patient Selection (shown when multiple patients found) -->
<div class="step hidden" id="stepSelectPatient">
    <div class="question-area">
        <h1>Who is checking in?</h1>
        <p id="multiplePatientMessage">We found multiple patients with this phone number. Please select who is checking in:</p>
        <div class="patient-options" id="patientOptions">
            <!-- Patient buttons will be added here dynamically -->
        </div>
        <div style="margin-top: 40px;">
            <button class="key" onclick="showNewPatientOption()" style="background: rgba(255,255,255,0.1); border: 2px solid rgba(164,124,91,0.3);">
                I'm a New Patient
            </button>
        </div>
    </div>
</div>
*/

// CSS to add for patient selection buttons:
/*
.patient-option-btn {
    display: block;
    width: 90%;
    max-width: 600px;
    margin: 15px auto;
    padding: 25px;
    background: rgba(255,255,255,0.05);
    border: 2px solid rgba(164,124,91,0.3);
    border-radius: 12px;
    color: white;
    cursor: pointer;
    transition: all 0.3s;
    text-align: left;
}

.patient-option-btn:hover {
    background: rgba(164,124,91,0.2);
    border-color: #A47C5B;
    transform: translateY(-2px);
}

.patient-option-btn .patient-name {
    font-size: 1.5rem;
    font-weight: 500;
    margin-bottom: 8px;
}

.patient-option-btn .patient-details {
    font-size: 1rem;
    opacity: 0.7;
    line-height: 1.5;
}

.patient-option-btn.selected {
    background: rgba(164,124,91,0.3);
    border-color: #A47C5B;
}
*/

// Store found patients
let foundPatients = [];
let patientCheckActive = false;

// Enhanced phone completion check
async function checkForDuplicatePatients() {
    if (formData.phoneRaw.length === 10 && !patientCheckActive) {
        patientCheckActive = true;
        
        try {
            const phone = formData.phoneRaw;
            
            // Get ALL patients with this phone
            const response = await fetch('/.netlify/functions/patient-lookup-multiple', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone: phone })
            });
            
            if (response.ok) {
                const result = await response.json();
                
                if (result.patients && result.patients.length > 1) {
                    // Multiple patients found
                    foundPatients = result.patients;
                    showPatientSelection(result.patients);
                } else if (result.patients && result.patients.length === 1) {
                    // Single patient - use their info
                    selectPatientAndContinue(result.patients[0]);
                } else {
                    // No patients found - continue as new patient
                    patientCheckActive = false;
                    nextStep();
                }
            } else {
                // Error - continue normal flow
                patientCheckActive = false;
                nextStep();
            }
        } catch (error) {
            console.error('Patient check error:', error);
            patientCheckActive = false;
            nextStep();
        }
    }
}

// Show patient selection screen
function showPatientSelection(patients) {
    // Update message based on patient count
    const message = document.getElementById('multiplePatientMessage');
    if (patients.length === 2) {
        message.textContent = 'We found 2 patients with this phone number. Please select who is checking in:';
    } else {
        message.textContent = `We found ${patients.length} patients with this phone number. Please select who is checking in:`;
    }
    
    // Create patient selection buttons
    const container = document.getElementById('patientOptions');
    container.innerHTML = '';
    
    patients.forEach((patient, index) => {
        const btn = document.createElement('button');
        btn.className = 'patient-option-btn';
        btn.onclick = () => selectPatientAndContinue(patient);
        
        // Build patient display info
        let details = [];
        
        // Add age if we have DOB
        if (patient.date_of_birth) {
            const age = calculateAge(patient.date_of_birth);
            details.push(`Age: ${age}`);
        }
        
        // Add email if different from others
        const uniqueEmail = !patients.some((p, i) => i !== index && p.email === patient.email);
        if (patient.email && uniqueEmail) {
            details.push(`Email: ${patient.email}`);
        }
        
        // Add client ID
        if (patient.client_id) {
            details.push(`ID: ${patient.client_id}`);
        }
        
        // Add location if available
        if (patient.first_visit_location) {
            details.push(`Location: ${patient.first_visit_location}`);
        }
        
        btn.innerHTML = `
            <div class="patient-name">${patient.first_name} ${patient.last_name}</div>
            <div class="patient-details">${details.join(' • ')}</div>
        `;
        
        container.appendChild(btn);
    });
    
    // Hide phone step, show selection step
    document.getElementById('step2').classList.remove('active');
    document.getElementById('step2').classList.add('hidden');
    document.getElementById('stepSelectPatient').classList.remove('hidden');
    document.getElementById('stepSelectPatient').classList.add('active');
}

// Calculate age from date of birth
function calculateAge(dob) {
    const birthDate = new Date(dob);
    const today = new Date();
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
        age--;
    }
    
    return age;
}

// Patient selected - continue with their info
function selectPatientAndContinue(patient) {
    // Store patient info
    formData.name = `${patient.first_name} ${patient.last_name}`.toUpperCase();
    formData.patientId = patient.id;
    formData.email = patient.email || '';
    formData.existingPatient = true;
    formData.selectedPatient = patient;
    
    // Hide selection, show name step (pre-filled)
    document.getElementById('stepSelectPatient').classList.add('hidden');
    document.getElementById('step1').classList.remove('hidden');
    document.getElementById('step1').classList.add('active');
    
    // Pre-fill name if input exists
    const nameInput = document.getElementById('nameInput');
    if (nameInput) {
        nameInput.value = formData.name;
    }
    
    updateProgress();
    patientCheckActive = false;
}

// Option for new patient
function showNewPatientOption() {
    formData.existingPatient = false;
    
    // Hide selection, show name step (empty)
    document.getElementById('stepSelectPatient').classList.add('hidden');
    document.getElementById('step1').classList.remove('hidden');
    document.getElementById('step1').classList.add('active');
    
    updateProgress();
    patientCheckActive = false;
}

// Add this check to updatePhoneDisplayFast when phone is complete:
/*
if (raw.length === 10) {
    formData.phone = `${raw.slice(0,3)}-${raw.slice(3,6)}-${raw.slice(6)}`;
    // Add delay to ensure UI updates first
    setTimeout(() => {
        checkForDuplicatePatients();
    }, 100);
}
*/