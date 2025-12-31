// Simple Patient Calendar Integration
console.log('Simple Patient Integration loading...');

// Make functions globally available for debugging
window.manuallyEnablePatientSearch = function() {
    console.log('Manually enabling patient search...');
    addPatientSearchToModal();
};

window.testPatientSearch = async function(searchTerm) {
    console.log('Testing patient search for:', searchTerm);
    const input = document.getElementById('patientSearch');
    if (input) {
        await searchPatients(searchTerm, input);
    } else {
        console.log('Patient search input not found');
    }
};

// Wait for page to fully load
window.addEventListener('load', function() {
    console.log('Page loaded, setting up patient integration...');
    
    // Add patient search functionality after a delay
    setTimeout(function() {
        setupPatientSearch();
    }, 1000);
});

function setupPatientSearch() {
    console.log('Setting up patient search...');
    
    // Check if we can access the modal functions
    if (typeof window.openModal === 'function') {
        console.log('openModal function found');
        
        // Override openModal to add patient search
        const originalOpenModal = window.openModal;
        window.openModal = function(date, time, providerId) {
            console.log('Opening appointment modal...');
            originalOpenModal(date, time, providerId);
            
            // Setup patient search after modal opens
            setTimeout(function() {
                addPatientSearchToModal();
            }, 100);
        };
    } else {
        console.log('openModal function not found');
    }
    
    // Also override editAppointment
    if (typeof window.editAppointment === 'function') {
        console.log('editAppointment function found');
        
        const originalEditAppointment = window.editAppointment;
        window.editAppointment = async function(appointmentId) {
            console.log('Editing appointment...');
            await originalEditAppointment(appointmentId);
            
            // Setup patient search after modal opens
            setTimeout(function() {
                addPatientSearchToModal();
            }, 100);
        };
    }
}

function addPatientSearchToModal() {
    console.log('Adding patient search to modal...');
    
    const searchInput = document.getElementById('patientSearch');
    if (!searchInput) {
        console.log('Patient search input not found');
        return;
    }
    
    console.log('Patient search input found:', searchInput);
    
    // Check if already setup
    if (searchInput.dataset.searchEnabled === 'true') {
        console.log('Search already enabled on this input');
        return;
    }
    
    // Add input listener directly (no cloning)
    searchInput.addEventListener('input', async function(e) {
        const searchTerm = e.target.value.trim();
        console.log('Input event fired, searching for:', searchTerm);
        
        if (searchTerm.length >= 2) {
            await searchPatients(searchTerm, searchInput);
        } else {
            removeDropdown();
        }
    });
    
    // Also add keyup listener as backup
    searchInput.addEventListener('keyup', async function(e) {
        const searchTerm = e.target.value.trim();
        console.log('Keyup event fired, searching for:', searchTerm);
        
        if (searchTerm.length >= 2) {
            await searchPatients(searchTerm, searchInput);
        } else {
            removeDropdown();
        }
    });
    
    // Add data attribute to track if it's been setup
    searchInput.dataset.searchEnabled = 'true';
    
    // Add visual indicator that search is enabled
    searchInput.style.backgroundColor = '#f0f9ff';
    searchInput.placeholder = 'Type to search patients...';
    
    // Test that it's working by adding a border
    searchInput.style.border = '2px solid #6B46C1';
    
    // Log to show it's ready
    console.log('✅ Patient search is now active on this input field');
}

async function searchPatients(searchTerm, inputElement) {
    try {
        console.log('Searching master_patients for:', searchTerm);
        
        // Search in master patients table
        const { data: patients, error } = await supabase
            .from('master_patients')
            .select('id, first_name, last_name, email, phone')
            .or(`first_name.ilike.%${searchTerm}%,last_name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%,phone.ilike.%${searchTerm}%`)
            .limit(10);
        
        if (error) {
            console.error('Search error:', error);
            return;
        }
        
        console.log('Found patients:', patients);
        showPatientDropdown(patients, searchTerm, inputElement);
        
    } catch (error) {
        console.error('Error searching patients:', error);
    }
}

function showPatientDropdown(patients, searchTerm, inputElement) {
    removeDropdown();
    
    const dropdown = document.createElement('div');
    dropdown.id = 'patientDropdown';
    dropdown.style.cssText = `
        position: absolute;
        top: 100%;
        left: 0;
        right: 0;
        background: white;
        border: 1px solid #e0e0e0;
        border-top: none;
        border-radius: 0 0 4px 4px;
        max-height: 200px;
        overflow-y: auto;
        z-index: 10000;
        box-shadow: 0 2px 4px rgba(0,0,0,0.1);
    `;
    
    if (patients.length === 0) {
        dropdown.innerHTML = `
            <div style="padding: 0.75rem; color: #657;">
                No patients found
            </div>
            <div style="padding: 0.75rem; cursor: pointer; font-weight: 600; color: #6B46C1; border-top: 1px solid #e0e0e0;" 
                 onclick="createNewPatient('${searchTerm.replace(/'/g, "\\'")}')">
                <i class="fas fa-plus"></i> Create new patient "${searchTerm}"
            </div>
        `;
    } else {
        patients.forEach(patient => {
            const option = document.createElement('div');
            option.style.cssText = 'padding: 0.75rem; cursor: pointer; border-bottom: 1px solid #f0f0f0;';
            option.innerHTML = `
                <div style="font-weight: 600;">${patient.first_name} ${patient.last_name}</div>
                <div style="font-size: 0.875rem; color: #657;">
                    ${patient.email || 'No email'} | ${patient.phone || 'No phone'}
                </div>
            `;
            option.addEventListener('click', () => selectPatient(patient, inputElement));
            option.addEventListener('mouseenter', () => option.style.background = '#f5f5f5');
            option.addEventListener('mouseleave', () => option.style.background = 'white');
            dropdown.appendChild(option);
        });
    }
    
    // Position dropdown
    inputElement.parentElement.style.position = 'relative';
    inputElement.parentElement.appendChild(dropdown);
}

function removeDropdown() {
    const existing = document.getElementById('patientDropdown');
    if (existing) existing.remove();
}

function selectPatient(patient, inputElement) {
    console.log('Selected patient:', patient);
    inputElement.value = `${patient.first_name} ${patient.last_name}`;
    inputElement.dataset.patientId = patient.id;
    
    // Also set hidden patient ID field if it exists
    const hiddenField = document.getElementById('patientId');
    if (hiddenField) {
        hiddenField.value = patient.id;
    }
    
    removeDropdown();
}

window.createNewPatient = async function(patientName) {
    try {
        console.log('Creating new patient:', patientName);
        
        // Parse the name
        const nameParts = patientName.trim().split(' ');
        const firstName = nameParts[0] || '';
        const lastName = nameParts.slice(1).join(' ') || '';
        
        const user = JSON.parse(localStorage.getItem('bewell_user') || '{}');
        
        const { data: newPatient, error } = await supabase
            .from('master_patients')
            .insert({
                first_name: firstName,
                last_name: lastName,
                created_by: user.username || 'calendar',
                is_active: true
            })
            .select()
            .single();
        
        if (error) throw error;
        
        console.log('Created patient:', newPatient);
        
        const searchInput = document.getElementById('patientSearch');
        if (searchInput) {
            selectPatient(newPatient, searchInput);
        }
        
        alert('New patient created successfully!');
        
    } catch (error) {
        console.error('Error creating patient:', error);
        alert('Failed to create patient: ' + error.message);
    }
};

// Override save appointment to use real patient ID
window.addEventListener('load', function() {
    setTimeout(function() {
        if (typeof window.saveAppointment === 'function') {
            console.log('Overriding saveAppointment...');
            
            const originalSaveAppointment = window.saveAppointment;
            window.saveAppointment = async function(event) {
                event.preventDefault();
                console.log('Custom saveAppointment called');
                
                const searchInput = document.getElementById('patientSearch');
                const hiddenField = document.getElementById('patientId');
                
                // Check if we have a patient ID
                const patientId = hiddenField?.value || searchInput?.dataset.patientId;
                
                if (!patientId && searchInput?.value) {
                    // No patient selected but name entered
                    const patientName = searchInput.value.trim();
                    if (confirm(`Create new patient "${patientName}"?`)) {
                        await createNewPatient(patientName);
                        // Now try saving again
                        return saveAppointment(event);
                    } else {
                        alert('Please select an existing patient or create a new one');
                        return;
                    }
                }
                
                // Call original function
                return originalSaveAppointment.call(this, event);
            };
        }
    }, 2000);
});