// Warm Leads Management System
let supabase = null;
let currentUser = null;
let editingLeadId = null;

// Initialize on page load
document.addEventListener('DOMContentLoaded', async function() {
    try {
        // Initialize Supabase using the marketing config method
        supabase = await window.initializeSupabase();
        
        // Get current user
        currentUser = window.getCurrentUser() || {
            email: localStorage.getItem('userEmail') || 'staff@bewelllifestylecenters.com',
            name: localStorage.getItem('userName') || 'Staff',
            role: localStorage.getItem('userRole') || 'staff',
            location: localStorage.getItem('userLocation') || 'all'
        };
        
        // Display user info
        document.querySelector('.username-display').textContent = currentUser.name;
        document.querySelector('.role-badge').textContent = currentUser.role;
        document.querySelector('.location-display').textContent = 
            currentUser.location === 'all' ? 'All Locations' : currentUser.location;
        
        // Load initial data
        await loadLeads();
        await loadStats();
        
        // Set up event listeners
        setupEventListeners();
        
    } catch (error) {
        console.error('Initialization error:', error);
        showToast('Failed to initialize warm leads system', 'error');
    }
});

// Set up event listeners
function setupEventListeners() {
    // Search input
    const searchInput = document.getElementById('searchInput');
    searchInput.addEventListener('input', debounce(filterLeads, 300));
    
    // Status filter
    const statusFilter = document.getElementById('statusFilter');
    statusFilter.addEventListener('change', filterLeads);
    
    // Phone formatting
    const phoneInput = document.getElementById('phone');
    phoneInput.addEventListener('input', formatPhoneNumber);
    phoneInput.addEventListener('blur', validatePhone);
    
    // Email validation
    const emailInput = document.getElementById('email');
    emailInput.addEventListener('blur', validateEmail);
}

// Format phone number as user types
function formatPhoneNumber(e) {
    let value = e.target.value.replace(/\D/g, '');
    let formattedValue = '';
    
    if (value.length > 0) {
        if (value.length <= 3) {
            formattedValue = `(${value}`;
        } else if (value.length <= 6) {
            formattedValue = `(${value.slice(0, 3)}) ${value.slice(3)}`;
        } else if (value.length <= 10) {
            formattedValue = `(${value.slice(0, 3)}) ${value.slice(3, 6)}-${value.slice(6)}`;
        } else {
            formattedValue = `(${value.slice(0, 3)}) ${value.slice(3, 6)}-${value.slice(6, 10)}`;
        }
    }
    
    e.target.value = formattedValue;
}

// Validate phone format
function validatePhone(e) {
    const phone = e.target.value;
    const phoneRegex = /^\(\d{3}\)\s\d{3}-\d{4}$/;
    
    if (phone && !phoneRegex.test(phone)) {
        e.target.setCustomValidity('Please enter phone in format: (555) 123-4567');
        e.target.reportValidity();
    } else {
        e.target.setCustomValidity('');
    }
}

// Validate email format
function validateEmail(e) {
    const email = e.target.value;
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    
    if (email && !emailRegex.test(email)) {
        e.target.setCustomValidity('Please enter a valid email address');
        e.target.reportValidity();
    } else {
        e.target.setCustomValidity('');
    }
}

// Set up modal event listeners for phone and email
function setupModalEventListeners() {
    const phoneInput = document.getElementById('phone');
    const emailInput = document.getElementById('email');
    
    // Remove existing listeners to avoid duplicates
    phoneInput.removeEventListener('input', formatPhoneNumber);
    phoneInput.removeEventListener('blur', validatePhone);
    emailInput.removeEventListener('blur', validateEmail);
    
    // Add fresh listeners
    phoneInput.addEventListener('input', formatPhoneNumber);
    phoneInput.addEventListener('blur', validatePhone);
    emailInput.addEventListener('blur', validateEmail);
}

// Load all leads
async function loadLeads() {
    try {
        const { data: leads, error } = await supabase
            .from('warm_leads')
            .select('*')
            .order('created_at', { ascending: false });
            
        if (error) throw error;
        
        displayLeads(leads);
        
    } catch (error) {
        console.error('Error loading leads:', error);
        showToast('Failed to load leads', 'error');
    }
}

// Display leads in table
function displayLeads(leads) {
    const tbody = document.getElementById('leadsTableBody');
    
    if (!leads || leads.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="8" class="empty-cell">
                    <i class="fas fa-inbox"></i>
                    <p>No leads found</p>
                </td>
            </tr>
        `;
        return;
    }
    
    tbody.innerHTML = leads.map(lead => {
        const fullName = `${lead.first_name} ${lead.last_name}`;
        const addressParts = [lead.address, lead.city, lead.state];
        if (lead.zip_code !== undefined) addressParts.push(lead.zip_code);
        const address = addressParts.filter(Boolean).join(', ');
        const statusClass = getStatusClass(lead.lead_status);
        
        return `
            <tr data-lead-id="${lead.id}">
                <td>${fullName}</td>
                <td>
                    ${lead.phone ? `<div><i class="fas fa-phone"></i> ${formatPhone(lead.phone)}</div>` : ''}
                    ${lead.email ? `<div><i class="fas fa-envelope"></i> ${lead.email}</div>` : ''}
                </td>
                <td>${address || '-'}</td>
                <td>${formatContactStatus(lead.contact_status)}</td>
                <td><span class="status-badge ${statusClass}">${formatLeadStatus(lead.lead_status)}</span></td>
                <td>${lead.event_source || '-'}</td>
                <td>${formatDate(lead.created_at)}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-icon" onclick="editLead('${lead.id}')" title="Edit">
                            <i class="fas fa-edit"></i>
                        </button>
                        ${lead.lead_status === 'made_appointment' && !lead.converted_to_patient ? `
                            <button class="btn-icon btn-success" onclick="showConvertModal('${lead.id}', '${fullName}')" title="Convert to Patient">
                                <i class="fas fa-user-check"></i>
                            </button>
                        ` : ''}
                        <button class="btn-icon btn-danger" onclick="deleteLead('${lead.id}')" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

// Load statistics
async function loadStats() {
    try {
        const { data: leads, error } = await supabase
            .from('warm_leads')
            .select('lead_status, converted_to_patient');
            
        if (error) throw error;
        
        const stats = {
            total: leads.length,
            appointments: leads.filter(l => l.lead_status === 'made_appointment').length,
            converted: leads.filter(l => l.converted_to_patient).length
        };
        
        document.getElementById('totalLeads').textContent = stats.total;
        document.getElementById('appointmentsMade').textContent = stats.appointments;
        document.getElementById('convertedCount').textContent = stats.converted;
        
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

// Show add lead modal
function showAddLeadModal() {
    editingLeadId = null;
    document.getElementById('modalTitle').textContent = 'Add New Lead';
    document.getElementById('leadForm').reset();
    document.getElementById('leadModal').classList.add('show');
    
    // Set up phone and email formatting/validation
    setupModalEventListeners();
}

// Show edit lead modal
async function editLead(leadId) {
    try {
        const { data: lead, error } = await supabase
            .from('warm_leads')
            .select('*')
            .eq('id', leadId)
            .single();
            
        if (error) throw error;
        
        editingLeadId = leadId;
        document.getElementById('modalTitle').textContent = 'Edit Lead';
        
        // Populate form
        document.getElementById('firstName').value = lead.first_name;
        document.getElementById('lastName').value = lead.last_name;
        document.getElementById('phone').value = lead.phone || '';
        document.getElementById('email').value = lead.email || '';
        document.getElementById('address').value = lead.address || '';
        document.getElementById('city').value = lead.city || '';
        document.getElementById('state').value = lead.state || '';
        document.getElementById('zipCode').value = lead.zip_code || '';
        document.getElementById('contactStatus').value = lead.contact_status || '';
        document.getElementById('leadStatus').value = lead.lead_status || '';
        document.getElementById('eventSource').value = lead.event_source || '';
        document.getElementById('eventDate').value = lead.event_date || '';
        document.getElementById('notes').value = lead.notes || '';
        
        document.getElementById('leadModal').classList.add('show');
        
        // Set up phone and email formatting/validation
        setupModalEventListeners();
        
    } catch (error) {
        console.error('Error loading lead:', error);
        showToast('Failed to load lead details', 'error');
    }
}

// Save lead (create or update)
async function saveLead(event) {
    event.preventDefault();
    
    // Build lead data object
    const leadData = {
        first_name: document.getElementById('firstName').value,
        last_name: document.getElementById('lastName').value,
        phone: document.getElementById('phone').value || null,
        email: document.getElementById('email').value || null,
        address: document.getElementById('address').value || null,
        city: document.getElementById('city').value || null,
        state: document.getElementById('state').value || null,
        contact_status: document.getElementById('contactStatus').value || null,
        lead_status: document.getElementById('leadStatus').value || null,
        event_source: document.getElementById('eventSource').value || null,
        event_date: document.getElementById('eventDate').value || null,
        notes: document.getElementById('notes').value || null,
    };
    
    // Try to add zip_code - will be ignored if column doesn't exist yet
    const zipCodeValue = document.getElementById('zipCode').value || null;
    if (zipCodeValue) {
        leadData.zip_code = zipCodeValue;
    }
    
    try {
        if (editingLeadId) {
            // Update existing lead
            leadData.updated_by = currentUser.email;
            leadData.updated_at = new Date().toISOString();
            
            const { error } = await supabase
                .from('warm_leads')
                .update(leadData)
                .eq('id', editingLeadId);
                
            if (error) throw error;
            
            showToast('Lead updated successfully', 'success');
            
        } else {
            // Create new lead
            leadData.created_by = currentUser.email;
            
            const { error } = await supabase
                .from('warm_leads')
                .insert(leadData);
                
            if (error) throw error;
            
            showToast('Lead added successfully', 'success');
        }
        
        closeLeadModal();
        await loadLeads();
        await loadStats();
        
    } catch (error) {
        console.error('Error saving lead:', error);
        showToast('Failed to save lead', 'error');
    }
}

// Delete lead
async function deleteLead(leadId) {
    if (!confirm('Are you sure you want to delete this lead?')) return;
    
    try {
        const { error } = await supabase
            .from('warm_leads')
            .delete()
            .eq('id', leadId);
            
        if (error) throw error;
        
        showToast('Lead deleted successfully', 'success');
        await loadLeads();
        await loadStats();
        
    } catch (error) {
        console.error('Error deleting lead:', error);
        showToast('Failed to delete lead', 'error');
    }
}

// Show convert to patient modal
function showConvertModal(leadId, leadName) {
    editingLeadId = leadId;
    document.getElementById('convertLeadName').textContent = leadName;
    document.getElementById('convertModal').classList.add('show');
}

// Convert lead to patient
async function confirmConvertToPatient() {
    try {
        // Get the lead data
        const { data: lead, error: leadError } = await supabase
            .from('warm_leads')
            .select('*')
            .eq('id', editingLeadId)
            .single();
            
        if (leadError) throw leadError;
        
        // Create patient record in master_patients
        // Using minimal fields until we verify the exact schema
        const patientData = {
            first_name: lead.first_name,
            last_name: lead.last_name,
            phone: lead.phone,
            email: lead.email,
            city: lead.city,
            state: lead.state,
            zip_code: lead.zip_code
        };
        
        const { data: newPatient, error: patientError } = await supabase
            .from('master_patients')
            .insert(patientData)
            .select()
            .single();
            
        if (patientError) throw patientError;
        
        // Update lead as converted
        const { error: updateError } = await supabase
            .from('warm_leads')
            .update({
                converted_to_patient: true,
                converted_date: new Date().toISOString(),
                patient_id: newPatient.id,
                updated_by: currentUser.email,
                updated_at: new Date().toISOString()
            })
            .eq('id', editingLeadId);
            
        if (updateError) throw updateError;
        
        showToast('Successfully converted to patient!', 'success');
        closeConvertModal();
        await loadLeads();
        await loadStats();
        
    } catch (error) {
        console.error('Error converting to patient:', error);
        showToast('Failed to convert to patient', 'error');
    }
}

// Filter leads based on search and status
function filterLeads() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const statusFilter = document.getElementById('statusFilter').value;
    
    const rows = document.querySelectorAll('#leadsTableBody tr');
    
    rows.forEach(row => {
        if (row.querySelector('.empty-cell')) return;
        
        const text = row.textContent.toLowerCase();
        const matchesSearch = !searchTerm || text.includes(searchTerm);
        
        const statusCell = row.querySelector('td:nth-child(5) .status-badge');
        const leadStatus = statusCell ? statusCell.textContent.toLowerCase().replace(/ /g, '_') : '';
        const matchesStatus = !statusFilter || leadStatus.includes(statusFilter);
        
        row.style.display = matchesSearch && matchesStatus ? '' : 'none';
    });
}

// Close modals
function closeLeadModal() {
    document.getElementById('leadModal').classList.remove('show');
    editingLeadId = null;
}

function closeConvertModal() {
    document.getElementById('convertModal').classList.remove('show');
    editingLeadId = null;
}

// Helper functions
function formatPhone(phone) {
    const cleaned = phone.replace(/\D/g, '');
    if (cleaned.length === 10) {
        return `(${cleaned.slice(0,3)}) ${cleaned.slice(3,6)}-${cleaned.slice(6)}`;
    }
    return phone;
}

function formatContactStatus(status) {
    if (!status) return '-';
    return status.split('_').map(word => 
        word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
}

function formatLeadStatus(status) {
    if (!status) return 'Pending';
    return status.split('_').map(word => 
        word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
}

function getStatusClass(status) {
    const classes = {
        'made_appointment': 'status-success',
        'not_interested': 'status-danger',
        'do_not_call': 'status-warning'
    };
    return classes[status] || 'status-default';
}

function formatDate(dateString) {
    return new Date(dateString).toLocaleDateString('en-US', {
        month: '2-digit',
        day: '2-digit',
        year: 'numeric'
    });
}

function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => toast.classList.add('show'), 100);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}


function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// Export to CSV function
async function exportToCSV() {
    try {
        // Fetch all leads for export
        const { data: leads, error } = await supabase
            .from('warm_leads')
            .select('*')
            .order('created_at', { ascending: false });
            
        if (error) throw error;
        
        if (!leads || leads.length === 0) {
            showToast('No leads to export', 'info');
            return;
        }
        
        // Define CSV headers
        const headers = [
            'First Name',
            'Last Name',
            'Phone',
            'Email',
            'Address',
            'City',
            'State',
            'Contact Status',
            'Lead Status',
            'Event Source',
            'Notes',
            'Date Added',
            'Added By'
        ];
        
        // Convert leads to CSV rows
        const csvRows = leads.map(lead => {
            return [
                lead.first_name || '',
                lead.last_name || '',
                lead.phone || '',
                lead.email || '',
                lead.address || '',
                lead.city || '',
                lead.state || '',
                formatContactStatus(lead.contact_status) || '',
                formatLeadStatus(lead.lead_status) || '',
                lead.event_source || '',
                lead.notes || '',
                formatDate(lead.created_at) || '',
                lead.created_by || ''
            ].map(field => {
                // Escape fields that contain commas, quotes, or newlines
                if (typeof field === 'string' && (field.includes(',') || field.includes('"') || field.includes('\n'))) {
                    return `"${field.replace(/"/g, '""')}"`;
                }
                return field;
            }).join(',');
        });
        
        // Combine headers and rows
        const csv = [headers.join(','), ...csvRows].join('\n');
        
        // Create blob and download
        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        const url = URL.createObjectURL(blob);
        
        // Generate filename with current date
        const date = new Date().toISOString().split('T')[0];
        const filename = `warm-leads-export-${date}.csv`;
        
        link.setAttribute('href', url);
        link.setAttribute('download', filename);
        link.style.display = 'none';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        showToast(`Exported ${leads.length} leads to ${filename}`, 'success');
        
    } catch (error) {
        console.error('Export error:', error);
        showToast('Failed to export leads', 'error');
    }
}

// Export functions for global access
window.showAddLeadModal = showAddLeadModal;
window.editLead = editLead;
window.saveLead = saveLead;
window.deleteLead = deleteLead;
window.showConvertModal = showConvertModal;
window.confirmConvertToPatient = confirmConvertToPatient;
window.closeLeadModal = closeLeadModal;
window.closeConvertModal = closeConvertModal;
window.exportToCSV = exportToCSV;