// Inline fix - modify existing calendar functions
console.log('Inline patient search fix loading...');

// Wait for the page to fully load
window.addEventListener('load', function() {
    console.log('Page loaded, applying inline patient search fix...');
    
    // Find where the modal is shown and inject our search setup
    setTimeout(function() {
        // Look for the modal element
        const modal = document.getElementById('appointmentModal');
        if (!modal) {
            console.error('Appointment modal not found!');
            return;
        }
        
        console.log('Found appointment modal');
        
        // Create a MutationObserver to watch for the 'show' class
        const observer = new MutationObserver(function(mutations) {
            mutations.forEach(function(mutation) {
                if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
                    if (modal.classList.contains('show')) {
                        console.log('Modal is showing, setting up patient search...');
                        setTimeout(setupInlinePatientSearch, 100);
                    }
                }
            });
        });
        
        // Start observing the modal for class changes
        observer.observe(modal, {
            attributes: true,
            attributeFilter: ['class']
        });
        
        console.log('Modal observer set up');
        
    }, 1000);
});

function setupInlinePatientSearch() {
    const searchInput = document.getElementById('patientSearch');
    if (!searchInput) {
        console.error('Patient search input not found!');
        return;
    }
    
    // Check if already set up
    if (searchInput.hasAttribute('data-search-active')) {
        console.log('Search already active');
        return;
    }
    
    console.log('Setting up patient search...');
    
    // Visual indicators
    searchInput.style.backgroundColor = '#e6f4ff';
    searchInput.style.border = '2px solid #1890ff';
    searchInput.placeholder = 'Start typing to search patients...';
    
    // Create results container
    let resultsDiv = searchInput.parentElement.querySelector('.patient-search-results');
    if (!resultsDiv) {
        resultsDiv = document.createElement('div');
        resultsDiv.className = 'patient-search-results';
        resultsDiv.style.cssText = `
            position: absolute;
            top: 100%;
            left: 0;
            right: 0;
            background: white;
            border: 1px solid #d9d9d9;
            border-radius: 4px;
            max-height: 300px;
            overflow-y: auto;
            z-index: 9999;
            display: none;
            box-shadow: 0 2px 8px rgba(0,0,0,0.15);
            margin-top: 4px;
        `;
        searchInput.parentElement.style.position = 'relative';
        searchInput.parentElement.appendChild(resultsDiv);
    }
    
    // Debounce timer
    let searchTimer;
    
    // Add search handler
    const handleSearch = async function(e) {
        const value = e.target.value.trim();
        console.log('Search input:', value);
        
        clearTimeout(searchTimer);
        
        if (value.length < 2) {
            resultsDiv.style.display = 'none';
            return;
        }
        
        searchTimer = setTimeout(async () => {
            console.log('Searching for patients:', value);
            
            try {
                const { data: patients, error } = await supabase
                    .from('master_patients')
                    .select('id, first_name, last_name, email, phone')
                    .or(`first_name.ilike.%${value}%,last_name.ilike.%${value}%,email.ilike.%${value}%,phone.ilike.%${value}%`)
                    .limit(10);
                
                if (error) {
                    console.error('Search error:', error);
                    return;
                }
                
                console.log('Search results:', patients);
                
                // Build results HTML
                resultsDiv.innerHTML = '';
                
                if (!patients || patients.length === 0) {
                    resultsDiv.innerHTML = `
                        <div style="padding: 12px; color: #657;">
                            No patients found
                        </div>
                        <div style="padding: 12px; border-top: 1px solid #f0f0f0; cursor: pointer; color: #1890ff; font-weight: 500;"
                             onmouseover="this.style.backgroundColor='#f5f5f5'"
                             onmouseout="this.style.backgroundColor='white'"
                             onclick="window.createPatientInline('${value.replace(/'/g, "\\'")}')">
                            <i class="fas fa-plus-circle"></i> Create new patient "${value}"
                        </div>
                    `;
                } else {
                    patients.forEach((patient, index) => {
                        const div = document.createElement('div');
                        div.style.cssText = 'padding: 12px; cursor: pointer; border-bottom: 1px solid #f0f0f0;';
                        if (index === patients.length - 1) div.style.borderBottom = 'none';
                        
                        div.innerHTML = `
                            <div style="font-weight: 500; color: #262626;">
                                ${patient.first_name} ${patient.last_name}
                            </div>
                            <div style="font-size: 12px; color: #8c8c8c; margin-top: 4px;">
                                ${patient.email || 'No email'} • ${patient.phone || 'No phone'}
                            </div>
                        `;
                        
                        div.onmouseover = () => div.style.backgroundColor = '#f5f5f5';
                        div.onmouseout = () => div.style.backgroundColor = 'white';
                        div.onclick = () => {
                            console.log('Selected patient:', patient);
                            searchInput.value = `${patient.first_name} ${patient.last_name}`;
                            searchInput.setAttribute('data-patient-id', patient.id);
                            
                            // Also update hidden field if it exists
                            const hiddenField = document.getElementById('patientId');
                            if (hiddenField) {
                                hiddenField.value = patient.id;
                                console.log('Updated hidden patient ID field:', patient.id);
                            }
                            
                            // Trigger change event to update any listeners
                            searchInput.dispatchEvent(new Event('change', { bubbles: true }));
                            
                            resultsDiv.style.display = 'none';
                        };
                        
                        resultsDiv.appendChild(div);
                    });
                }
                
                resultsDiv.style.display = 'block';
                
            } catch (err) {
                console.error('Search failed:', err);
            }
        }, 300);
    };
    
    // Attach handlers
    searchInput.addEventListener('input', handleSearch);
    searchInput.addEventListener('focus', handleSearch);
    
    // Hide results on blur
    searchInput.addEventListener('blur', function() {
        setTimeout(() => {
            resultsDiv.style.display = 'none';
        }, 200);
    });
    
    // Mark as active
    searchInput.setAttribute('data-search-active', 'true');
    
    console.log('✅ Patient search is now active!');
}

// Global function for creating patients
window.createPatientInline = async function(name) {
    try {
        console.log('Creating patient:', name);
        
        const parts = name.trim().split(' ');
        const user = JSON.parse(localStorage.getItem('bewell_user') || '{}');
        
        const { data: patient, error } = await supabase
            .from('master_patients')
            .insert({
                first_name: parts[0] || '',
                last_name: parts.slice(1).join(' ') || '',
                created_by: user.username || 'calendar',
                is_active: true
            })
            .select()
            .single();
        
        if (error) throw error;
        
        console.log('Patient created:', patient);
        
        // Update the input
        const searchInput = document.getElementById('patientSearch');
        if (searchInput) {
            searchInput.value = `${patient.first_name} ${patient.last_name}`;
            searchInput.setAttribute('data-patient-id', patient.id);
            
            const hiddenField = document.getElementById('patientId');
            if (hiddenField) {
                hiddenField.value = patient.id;
            }
        }
        
        // Hide results
        const resultsDiv = document.querySelector('.patient-search-results');
        if (resultsDiv) {
            resultsDiv.style.display = 'none';
        }
        
        alert('Patient created successfully!');
        
    } catch (err) {
        console.error('Failed to create patient:', err);
        alert('Failed to create patient: ' + err.message);
    }
};

console.log('Inline patient search fix ready!');