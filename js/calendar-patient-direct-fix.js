// Direct fix for patient search in calendar
console.log('Patient search direct fix loading...');

// Global flag to track if we've initialized
let patientSearchInitialized = false;

// Function to setup patient search on the input
function setupPatientSearchDirect() {
    const searchInput = document.getElementById('patientSearch');
    if (!searchInput) {
        console.log('Patient input not found, will retry...');
        return false;
    }
    
    // Skip if already setup
    if (searchInput.dataset.searchSetup === 'true') {
        return true;
    }
    
    console.log('Setting up patient search on input...');
    
    // Style the input to show it's active
    searchInput.style.backgroundColor = '#f0f9ff';
    searchInput.style.border = '2px solid #6B46C1';
    searchInput.placeholder = 'Type to search patients...';
    
    // Create dropdown container
    let dropdown = document.getElementById('patientDropdown');
    if (!dropdown) {
        dropdown = document.createElement('div');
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
            display: none;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        `;
        searchInput.parentElement.style.position = 'relative';
        searchInput.parentElement.appendChild(dropdown);
    }
    
    // Add search functionality
    searchInput.oninput = async function(e) {
        const searchTerm = e.target.value.trim();
        console.log('Searching for:', searchTerm);
        
        if (searchTerm.length < 2) {
            dropdown.style.display = 'none';
            return;
        }
        
        try {
            // Search patients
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
            
            // Clear dropdown
            dropdown.innerHTML = '';
            
            if (patients.length === 0) {
                dropdown.innerHTML = `
                    <div style="padding: 0.75rem; color: #657;">
                        No patients found
                    </div>
                    <div style="padding: 0.75rem; cursor: pointer; font-weight: 600; color: #6B46C1; border-top: 1px solid #e0e0e0;">
                        <i class="fas fa-plus"></i> Create new patient "${searchTerm}"
                    </div>
                `;
                
                // Add click handler for create
                dropdown.lastElementChild.onclick = async function() {
                    await createNewPatientDirect(searchTerm);
                };
            } else {
                // Add patient options
                patients.forEach(patient => {
                    const option = document.createElement('div');
                    option.style.cssText = 'padding: 0.75rem; cursor: pointer; border-bottom: 1px solid #f0f0f0;';
                    option.innerHTML = `
                        <div style="font-weight: 600;">${patient.first_name} ${patient.last_name}</div>
                        <div style="font-size: 0.875rem; color: #657;">
                            ${patient.email || 'No email'} | ${patient.phone || 'No phone'}
                        </div>
                    `;
                    
                    option.onmouseover = () => option.style.background = '#f5f5f5';
                    option.onmouseout = () => option.style.background = 'white';
                    option.onclick = () => {
                        searchInput.value = `${patient.first_name} ${patient.last_name}`;
                        searchInput.dataset.patientId = patient.id;
                        
                        // Also set hidden field if exists
                        const hiddenField = document.getElementById('patientId');
                        if (hiddenField) hiddenField.value = patient.id;
                        
                        dropdown.style.display = 'none';
                        console.log('Selected patient:', patient);
                    };
                    
                    dropdown.appendChild(option);
                });
            }
            
            dropdown.style.display = 'block';
            
        } catch (error) {
            console.error('Search error:', error);
        }
    };
    
    // Hide dropdown on blur
    searchInput.onblur = function() {
        setTimeout(() => {
            dropdown.style.display = 'none';
        }, 200);
    };
    
    // Mark as setup
    searchInput.dataset.searchSetup = 'true';
    console.log('✅ Patient search is now active!');
    
    return true;
}

// Create new patient
async function createNewPatientDirect(patientName) {
    try {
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
        
        // Select the new patient
        const searchInput = document.getElementById('patientSearch');
        if (searchInput) {
            searchInput.value = `${newPatient.first_name} ${newPatient.last_name}`;
            searchInput.dataset.patientId = newPatient.id;
            
            const hiddenField = document.getElementById('patientId');
            if (hiddenField) hiddenField.value = newPatient.id;
        }
        
        alert('New patient created successfully!');
        
    } catch (error) {
        console.error('Error creating patient:', error);
        alert('Failed to create patient: ' + error.message);
    }
}

// Watch for modal to open using MutationObserver
const observer = new MutationObserver(function(mutations) {
    mutations.forEach(function(mutation) {
        mutation.addedNodes.forEach(function(node) {
            if (node.nodeType === 1) { // Element node
                // Check if it's the appointment modal
                if (node.id === 'appointmentModal' || (node.querySelector && node.querySelector('#appointmentModal'))) {
                    console.log('Appointment modal detected!');
                    setTimeout(() => {
                        setupPatientSearchDirect();
                    }, 100);
                }
            }
        });
    });
    
    // Also check if modal became visible
    const modal = document.getElementById('appointmentModal');
    if (modal && modal.style.display !== 'none') {
        if (!patientSearchInitialized) {
            console.log('Modal is visible, setting up search...');
            patientSearchInitialized = true;
            setTimeout(() => {
                setupPatientSearchDirect();
                patientSearchInitialized = false; // Reset for next time
            }, 100);
        }
    }
});

// Start observing when DOM is ready
if (document.body) {
    observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['style']
    });
} else {
    document.addEventListener('DOMContentLoaded', function() {
        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['style']
        });
    });
}

// Also try to catch modal open by intercepting functions
setTimeout(function() {
    if (typeof window.openModal === 'function') {
        const originalOpenModal = window.openModal;
        window.openModal = function() {
            console.log('openModal intercepted!');
            const result = originalOpenModal.apply(this, arguments);
            setTimeout(setupPatientSearchDirect, 200);
            return result;
        };
    }
    
    if (typeof window.editAppointment === 'function') {
        const originalEditAppointment = window.editAppointment;
        window.editAppointment = function() {
            console.log('editAppointment intercepted!');
            const result = originalEditAppointment.apply(this, arguments);
            setTimeout(setupPatientSearchDirect, 200);
            return result;
        };
    }
}, 2000);

console.log('Patient search direct fix ready!');