// Patient Calendar - Master Database Integration
(function() {
    console.log('Calendar Patient Integration loading...');
    
    // Wait for everything to load
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initializeIntegration);
    } else {
        // Add delay to ensure main functions are defined
        setTimeout(initializeIntegration, 500);
    }
    
    function initializeIntegration() {
        console.log('Initializing patient integration...');
        
        // Search patients from master database
        window.searchMasterPatients = async function(searchTerm) {
        if (!searchTerm || searchTerm.length < 2) return [];
        
        try {
            // Search by name, email or phone
            const { data: patients, error } = await supabase
                .from('master_patients')
                .select('id, first_name, last_name, email, phone')
                .or(`first_name.ilike.%${searchTerm}%,last_name.ilike.%${searchTerm}%,email.ilike.%${searchTerm}%,phone.ilike.%${searchTerm}%`)
                .limit(10);
            
            if (error) throw error;
            
            return patients || [];
        } catch (error) {
            console.error('Error searching patients:', error);
            return [];
        }
    };
    
    // Create new patient in master database
    window.createMasterPatient = async function(patientName) {
        try {
            // Parse the name (assuming "First Last" format)
            const nameParts = patientName.trim().split(' ');
            const firstName = nameParts[0] || '';
            const lastName = nameParts.slice(1).join(' ') || '';
            
            // Get user info for created_by
            const user = JSON.parse(localStorage.getItem('bewell_user') || '{}');
            
            const patientData = {
                first_name: firstName,
                last_name: lastName,
                created_by: user.username || 'calendar_system',
                created_at: new Date().toISOString(),
                is_active: true
            };
            
            const { data, error } = await supabase
                .from('master_patients')
                .insert(patientData)
                .select()
                .single();
            
            if (error) throw error;
            
            return data;
        } catch (error) {
            console.error('Error creating patient:', error);
            throw error;
        }
    };
    
    // Setup patient search autocomplete
    window.setupPatientAutocomplete = function() {
        const searchInput = document.getElementById('patientSearch');
        if (!searchInput) return;
        
        // Remove any existing autocomplete
        const existingDropdown = document.getElementById('patientDropdown');
        if (existingDropdown) existingDropdown.remove();
        
        // Create dropdown container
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
            z-index: 1000;
            display: none;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        `;
        
        // Position dropdown relative to input
        searchInput.parentElement.style.position = 'relative';
        searchInput.parentElement.appendChild(dropdown);
        
        let searchTimeout;
        let selectedPatientId = null;
        
        // Search on input
        searchInput.addEventListener('input', async function() {
            clearTimeout(searchTimeout);
            const searchTerm = this.value.trim();
            
            // Clear selected patient if user is typing
            selectedPatientId = null;
            searchInput.dataset.patientId = '';
            
            if (searchTerm.length < 2) {
                dropdown.style.display = 'none';
                return;
            }
            
            searchTimeout = setTimeout(async () => {
                const patients = await searchMasterPatients(searchTerm);
                
                if (patients.length === 0) {
                    dropdown.innerHTML = `
                        <div style="padding: 0.75rem; color: #657; border-bottom: 1px solid #e0e0e0;">
                            No patients found
                        </div>
                        <div style="padding: 0.75rem; cursor: pointer; font-weight: 600; color: #6B46C1;" 
                             onclick="createNewPatientFromSearch('${searchTerm}')">
                            <i class="fas fa-plus"></i> Create new patient "${searchTerm}"
                        </div>
                    `;
                } else {
                    dropdown.innerHTML = patients.map(patient => `
                        <div class="patient-option" style="padding: 0.75rem; cursor: pointer; border-bottom: 1px solid #f0f0f0;"
                             onmouseover="this.style.background='#f5f5f5'" 
                             onmouseout="this.style.background='white'"
                             onclick="selectPatient('${patient.id}', '${patient.first_name} ${patient.last_name}')">
                            <div style="font-weight: 600;">${patient.first_name} ${patient.last_name}</div>
                            <div style="font-size: 0.875rem; color: #657;">
                                ${patient.email || 'No email'} | ${patient.phone || 'No phone'}
                            </div>
                        </div>
                    `).join('');
                }
                
                dropdown.style.display = 'block';
            }, 300);
        });
        
        // Hide dropdown on blur
        searchInput.addEventListener('blur', function() {
            setTimeout(() => {
                dropdown.style.display = 'none';
            }, 200);
        });
        
        // Store selected patient
        window.selectPatient = function(patientId, patientName) {
            selectedPatientId = patientId;
            searchInput.value = patientName;
            searchInput.dataset.patientId = patientId;
            dropdown.style.display = 'none';
        };
        
        // Create new patient from search
        window.createNewPatientFromSearch = async function(patientName) {
            try {
                const newPatient = await createMasterPatient(patientName);
                selectPatient(newPatient.id, `${newPatient.first_name} ${newPatient.last_name}`);
                alert('New patient created successfully!');
            } catch (error) {
                alert('Failed to create patient: ' + error.message);
            }
        };
    };
    
    // Override the save appointment function to use master patient ID
    const originalSaveAppointment = window.saveAppointment;
    console.log('Original saveAppointment:', originalSaveAppointment);
    
    window.saveAppointment = async function(event) {
        console.log('Custom saveAppointment called');
        event.preventDefault();
        
        const form = document.getElementById('appointmentForm');
        const isEditMode = form.dataset.editMode === 'true';
        const appointmentId = form.dataset.appointmentId;
        const searchInput = document.getElementById('patientSearch');
        
        try {
            let patientId = searchInput.dataset.patientId;
            const patientName = searchInput.value.trim();
            
            // If no patient selected but name entered, create new patient
            if (!patientId && patientName) {
                if (!confirm(`Create new patient "${patientName}"?`)) {
                    return;
                }
                const newPatient = await createMasterPatient(patientName);
                patientId = newPatient.id;
            }
            
            if (!patientId) {
                alert('Please select or create a patient');
                return;
            }
            
            // Get form data
            const service = document.getElementById('serviceSelect').value;
            const providerId = document.getElementById('providerSelect').value;
            const date = document.getElementById('appointmentDate').value;
            const startTime = document.getElementById('startTime').value;
            const duration = parseInt(document.getElementById('duration').value);
            const notes = document.getElementById('notes').value;
            
            // Calculate end time
            const [hours, mins] = startTime.split(':').map(Number);
            const totalMinutes = hours * 60 + mins + duration;
            const endHours = Math.floor(totalMinutes / 60);
            const endMins = totalMinutes % 60;
            const endTime = `${endHours.toString().padStart(2, '0')}:${endMins.toString().padStart(2, '0')}`;
            
            const provider = staffMembers.find(s => s.id === providerId);
            const user = JSON.parse(localStorage.getItem('bewell_user') || '{}');
            
            const appointmentData = {
                patient_id: patientId, // Using real master patient ID
                start_time: new Date(`${date}T${startTime}`).toISOString(),
                end_time: new Date(`${date}T${endTime}`).toISOString(),
                location: user.location || 'Birmingham',
                service_key: service,
                service_name: document.querySelector(`#serviceSelect option[value="${service}"]`).textContent,
                provider: provider?.name,
                notes: notes || '',
                status: 'scheduled',
                meta: {
                    patient_name: patientName, // Keep for backwards compatibility
                    provider_id: providerId,
                    staff_id: providerId,
                    created_by: user.username || 'unknown'
                }
            };
            
            if (isEditMode) {
                // Update existing appointment
                const { data, error } = await supabase
                    .from('appointments')
                    .update(appointmentData)
                    .eq('id', appointmentId)
                    .select();
                
                if (error) throw error;
                alert('Appointment updated successfully!');
            } else {
                // Insert new appointment
                const { data, error } = await supabase
                    .from('appointments')
                    .insert(appointmentData)
                    .select();
                
                if (error) throw error;
                alert('Appointment created successfully!');
            }
            
            closeModal();
            await loadAppointments();
            renderCalendar();
            
        } catch (error) {
            console.error('Error saving appointment:', error);
            alert('Failed to save appointment: ' + error.message);
        }
    };
    
    // Initialize autocomplete when modal opens
    const originalOpenModal = window.openModal;
    console.log('Original openModal:', originalOpenModal);
    
    window.openModal = function(date, time, providerId) {
        console.log('Custom openModal called');
        originalOpenModal(date, time, providerId);
        setTimeout(() => {
            setupPatientAutocomplete();
        }, 100);
    };
    
    // Also setup when editing
    const originalEditAppointment = window.editAppointment;
    window.editAppointment = async function(appointmentId) {
        await originalEditAppointment(appointmentId);
        setTimeout(() => {
            setupPatientAutocomplete();
        }, 100);
    };
    
        console.log('Calendar Patient Integration loaded!');
    } // End initializeIntegration
})();