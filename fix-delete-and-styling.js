// Fix for delete button and last row styling issues
// This file contains fixes for the Be Well front desk dashboard

// 1. Enhanced delete function with better error handling
function enhancedDeletePatient(id) {
    console.log('🗑️ Enhanced delete function called for ID:', id);
    
    // Get the current data
    let allCheckins = JSON.parse(localStorage.getItem('allCheckins') || '[]');
    console.log('Current checkins count:', allCheckins.length);
    
    // Find the patient with multiple strategies
    let patientIndex = -1;
    let patient = null;
    
    // Try exact match
    patientIndex = allCheckins.findIndex(c => c.id === id);
    
    // Try string match
    if (patientIndex === -1) {
        patientIndex = allCheckins.findIndex(c => String(c.id) === String(id));
    }
    
    // Try trimmed string match
    if (patientIndex === -1) {
        patientIndex = allCheckins.findIndex(c => String(c.id).trim() === String(id).trim());
    }
    
    // Try parsing as number if applicable
    if (patientIndex === -1 && !isNaN(id)) {
        patientIndex = allCheckins.findIndex(c => Number(c.id) === Number(id));
    }
    
    if (patientIndex !== -1) {
        patient = allCheckins[patientIndex];
        console.log('Found patient to delete:', patient);
        
        // Confirm deletion
        const patientName = patient.name || patient.patient_name || 'this patient';
        if (!confirm(`Are you sure you want to delete ${patientName}?\n\nThis action cannot be undone.`)) {
            return;
        }
        
        // Remove from array
        allCheckins.splice(patientIndex, 1);
        
        // Save back to localStorage
        localStorage.setItem('allCheckins', JSON.stringify(allCheckins));
        console.log('✅ Patient deleted. New count:', allCheckins.length);
        
        // Force reload the display
        if (typeof loadCheckins === 'function') {
            loadCheckins();
        } else {
            // Fallback: reload the page
            location.reload();
        }
    } else {
        console.error('❌ Patient not found with ID:', id);
        alert('Unable to find patient to delete. Please refresh the page and try again.');
    }
}

// 2. Fix for last row styling
function fixLastRowStyling() {
    // Add CSS to ensure last row is visible
    const style = document.createElement('style');
    style.textContent = `
        /* Fix for white text on white background in last row */
        .checkins-table tbody tr:last-child {
            background-color: var(--card-bg, #ffffff) !important;
            color: var(--text-color, #333333) !important;
        }
        
        .checkins-table tbody tr:last-child td {
            color: var(--text-color, #333333) !important;
            background-color: transparent !important;
        }
        
        /* Ensure all table rows have proper contrast */
        .checkins-table tbody tr {
            background-color: var(--card-bg, #ffffff);
            color: var(--text-color, #333333);
        }
        
        .checkins-table tbody tr:nth-child(even) {
            background-color: rgba(0, 0, 0, 0.02);
        }
        
        .checkins-table tbody tr:hover {
            background-color: rgba(164, 124, 91, 0.1);
        }
        
        /* Ensure text is always visible */
        .checkins-table td {
            color: var(--text-color, #333333) !important;
        }
    `;
    document.head.appendChild(style);
}

// Auto-apply fixes when this script loads
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fixLastRowStyling);
} else {
    fixLastRowStyling();
}

// Export functions for use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        enhancedDeletePatient,
        fixLastRowStyling
    };
}